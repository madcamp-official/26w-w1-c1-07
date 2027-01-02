import { logError } from "@/lib/log";
import { z } from "zod";
import { getCurrentUserId } from "@/lib/current-user";
import { MAX_DOC_ANSWER_LENGTH } from "@/lib/document-rules";
import { answerDoc } from "@/lib/documents";
import { errorResponse, isId } from "@/lib/http";

const Body = z.object({
  answers: z
    .array(
      z.object({
        id: z.string().refine(isId),
        answer: z
          .string()
          .trim()
          .max(MAX_DOC_ANSWER_LENGTH)
          .refine((value) => !value.includes("\0")),
      }),
    )
    .max(20),
});

// POST /api/documents/2/answers: 질문에 답하고 글쓰기를 시작한다. 빈 답은 건너뛴 것으로 본다.
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/documents/[id]/answers">,
) {
  const { id } = await params;
  if (!isId(id)) return errorResponse("문서를 찾을 수 없습니다.", 404);
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("답변을 확인해 주세요.", 400);
  try {
    const answers = new Map(parsed.data.answers.map((item) => [item.id, item.answer]));
    const started = await answerDoc(await getCurrentUserId(), id, answers);
    return started
      ? new Response(null, { status: 202 })
      : errorResponse("지금은 답변을 받을 수 없습니다. 화면을 새로고침해 주세요.", 409);
  } catch (error) {
    logError("답변 저장 실패", error);
    return errorResponse("답변을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }
}
