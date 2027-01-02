import "server-only";
import { logError } from "@/lib/log";
import { z } from "zod";
import { LimitError } from "@/lib/ai/limit";
import { FileError } from "@/lib/files/open-file";

// 주소의 번호는 글자로 들어온다. bigint로 바꿀 수 있는 숫자만 통과시킨다.
export function isId(id: string) {
  return /^\d{1,18}$/.test(id);
}

export function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

// 형식이 틀렸을 때, 우리가 쓴 한국어 안내가 있으면 그것을 보여 준다.
export function invalidResponse(issues: { message: string }[]) {
  const message = issues.map((issue) => issue.message).find((text) => /[가-힣]/.test(text));
  return errorResponse(message ?? "내용과 길이를 확인해 주세요.", 400);
}

// API의 일을 실행한다. 오류가 나면 자세한 내용은 서버에만 남기고 짧은 안내를 보낸다.
export async function handle(action: string, work: () => Promise<Response>) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof FileError) return errorResponse(error.message, 400);
    if (error instanceof LimitError) return errorResponse(error.message, 429);
    logError(`${action} 실패`, error);
    return errorResponse(`${action}에 실패했습니다. 잠시 후 다시 시도해 주세요.`, 500);
  }
}

// 요청의 내용을 읽고 형식을 검사한다. 맞지 않으면 오류 응답을 돌려준다.
export async function readBody<T extends z.ZodType>(request: Request, schema: T) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  return parsed.success
    ? { data: parsed.data as z.infer<T>, error: null }
    : { data: null, error: invalidResponse(parsed.error.issues) };
}

// 꼭 써야 하는 짧은 글
export const shortText = (name: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${name} 입력해 주세요.`)
    .max(max, `${max}자까지 쓸 수 있습니다.`)
    .refine((text) => !text.includes("\0"));

export const noContent = () => new Response(null, { status: 204 });
