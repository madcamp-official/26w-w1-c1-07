import { logError } from "@/lib/log";
import { z } from "zod";
import { getCurrentUserId } from "@/lib/current-user";
import { MAX_DOC_CONTENT_LENGTH } from "@/lib/document-rules";
import { updateItem } from "@/lib/documents";
import { errorResponse, isId } from "@/lib/http";

const Body = z.object({
  content: z
    .string()
    .trim()
    .min(1)
    .max(MAX_DOC_CONTENT_LENGTH)
    .refine((value) => !value.includes("\0"))
    .nullable(),
});

// PATCH /api/document-items/7: 항목의 글을 직접 고친다. null을 보내면 AI가 쓴 글로 되돌린다.
export async function PATCH(
  request: Request,
  { params }: RouteContext<"/api/document-items/[id]">,
) {
  const { id } = await params;
  const notFound = () => errorResponse("고칠 항목을 찾을 수 없습니다.", 404);
  if (!isId(id)) return notFound();
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("글의 내용과 길이를 확인해 주세요.", 400);
  try {
    const updated = await updateItem(await getCurrentUserId(), id, parsed.data.content);
    return updated ? new Response(null, { status: 204 }) : notFound();
  } catch (error) {
    logError("항목 수정 실패", error);
    return errorResponse("저장하지 못했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }
}
