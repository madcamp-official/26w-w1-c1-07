import { logError } from "@/lib/log";
import { z } from "zod";
import { TRAITS } from "@/lib/activity-rules";
import { getCurrentUserId } from "@/lib/current-user";
import { deleteDoc, setKeywords } from "@/lib/documents";
import { errorResponse, handle, invalidResponse, isId, noContent } from "@/lib/http";

// DELETE /api/documents/2: 문서를 지운다. 질문에 답하며 활동에 저장한 내용은 남는다.
export async function DELETE(_request: Request, { params }: RouteContext<"/api/documents/[id]">) {
  const { id } = await params;
  const notFound = () => errorResponse("문서를 찾을 수 없습니다.", 404);
  if (!isId(id)) return notFound();
  try {
    const deleted = await deleteDoc(await getCurrentUserId(), id);
    return deleted ? new Response(null, { status: 204 }) : notFound();
  } catch (error) {
    logError("문서 삭제 실패", error);
    return errorResponse("삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }
}

const Body = z.object({ keywords: z.array(z.enum(TRAITS)).max(3, "핵심 역량은 3개까지 고를 수 있습니다.") });

// PATCH /api/documents/2: 이력서에 넣을 핵심 역량을 정한다.
export async function PATCH(request: Request, { params }: RouteContext<"/api/documents/[id]">) {
  const { id } = await params;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidResponse(parsed.error.issues);
  return handle("저장", async () =>
    isId(id) && (await setKeywords(await getCurrentUserId(), id, [...new Set(parsed.data.keywords)]))
      ? noContent()
      : errorResponse("문서를 찾을 수 없습니다.", 404),
  );
}
