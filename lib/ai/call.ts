import "server-only";
import { logError } from "@/lib/log";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { Response, ResponseInput } from "openai/resources/responses/responses";
import { z } from "zod";
import { addSpending, checkSpending } from "@/lib/ai/budget";
import { maskPersonal } from "@/lib/ai/mask";
import { modelOf, type ModelEnv } from "@/lib/ai/models";
import { getPool } from "@/lib/db";

type Call<T extends z.ZodType> = {
  userId: string;
  step:
    | "analyze"
    | "file"
    | "classify"
    | "document_plan"
    | "document_write"
    | "document_check"
    | "document_translate"
    | "form"
    | "recommend";
  modelEnv: ModelEnv;
  effort: "low" | "medium" | "high";
  timeoutMs: number;
  instructions: string;
  input: string | ResponseInput; // 사진과 PDF는 글자가 아니라 입력 목록으로 보낸다.
  schema: T;
  webSearch?: boolean;
  // 답 말고 다른 정보(찾아본 웹 주소)가 필요할 때 쓴다.
  onResponse?: (response: Response) => void;
};

// 글만 가린다. 사진과 PDF는 그대로 보낼 수밖에 없다.
function maskInput(input: string | ResponseInput): string | ResponseInput {
  if (typeof input === "string") return maskPersonal(input);
  return input.map((message) =>
    "content" in message && Array.isArray(message.content)
      ? ({
          ...message,
          content: message.content.map((part) =>
            part.type === "input_text" ? { ...part, text: maskPersonal(part.text) } : part,
          ),
        } as typeof message)
      : message,
  );
}

// 오류 문구에는 일기나 AI의 답이 섞일 수 있으므로 종류와 번호만 남긴다.
function describe(error: unknown) {
  if (error instanceof OpenAI.APIError) return `OpenAI ${error.status ?? "연결 실패"} ${error.code ?? ""}`.trim();
  if (error instanceof AiError) return error.message;
  return error instanceof Error ? error.name : "unknown";
}

class AiError extends Error {}

// 모든 AI 호출이 지나는 곳. 정해진 형식의 답을 받고, 비용을 알 수 있게 실행 기록을 남긴다.
export async function callAi<T extends z.ZodType>(call: Call<T>): Promise<z.infer<T>> {
  // 이미 시작한 문서는 마칠 수 있게, 하루 한도보다 조금 더 쓸 수 있다.
  await checkSpending(call.userId, 1.2);
  const startedAt = Date.now();
  const model = modelOf(call.modelEnv);
  let inputTokens: number | null = null;
  let outputTokens: number | null = null;
  let failure: string | null = null;

  try {
    if (!model) throw new AiError(`${call.modelEnv}이 없습니다. .env.local을 확인하세요.`);
    // OPENAI_API_KEY는 OpenAI 도구가 환경 변수에서 스스로 읽는다.
    const client = new OpenAI({ timeout: call.timeoutMs, maxRetries: 1 });
    const response = await client.responses.create({
      model,
      instructions: call.instructions,
      input: maskInput(call.input),
      reasoning: { effort: call.effort },
      max_output_tokens: 16_000,
      text: { format: zodTextFormat(call.schema, call.step) },
      ...(call.webSearch && {
        tools: [{ type: "web_search" as const }],
        include: ["web_search_call.action.sources" as const],
      }),
      store: false, // 나중에 다시 꺼내 볼 수 있게 OpenAI에 저장하는 기능을 끈다.
    });
    inputTokens = response.usage?.input_tokens ?? null;
    outputTokens = response.usage?.output_tokens ?? null;
    if (response.status !== "completed" || response.output_text === "") {
      const reason = response.incomplete_details?.reason ?? response.error?.code ?? "no_output";
      throw new AiError(`AI가 답을 끝내지 못했습니다: ${reason}`);
    }
    call.onResponse?.(response);
    return call.schema.parse(JSON.parse(response.output_text));
  } catch (error) {
    failure = describe(error);
    console.error(`AI 호출 실패 (${call.step}):`, failure);
    throw new Error(failure);
  } finally {
    await addSpending(call.userId, model, inputTokens ?? 0, outputTokens ?? 0);
    await getPool()
      .query(
        `INSERT INTO ai_runs
           (user_id, step, model, ok, input_tokens, output_tokens, duration_ms, error)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          call.userId,
          call.step,
          model,
          failure === null,
          inputTokens,
          outputTokens,
          Date.now() - startedAt,
          failure,
        ],
      )
      .catch((dbError) => logError("AI 실행 기록을 남기지 못함", dbError));
  }
}
