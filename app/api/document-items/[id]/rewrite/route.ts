import { z } from "zod";
import { withGuestTurns } from "@/lib/ai/limit";
import { getCurrentUserId } from "@/lib/current-user";
import { rewriteItem } from "@/lib/documents";
import { errorResponse, handle, isId } from "@/lib/http";

const Body = z.object({ activityId: z.string().refine(isId).nullable() });

// POST /api/document-items/7/rewrite: 항목 하나를 다시 쓴다. 활동의 번호를 보내면 대표 활동을 바꾼다.
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/document-items/[id]/rewrite">,
) {
  const { id } = await params;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!isId(id) || !parsed.success) return errorResponse("바꿀 내용을 확인해 주세요.", 400);
  return handle("다시 쓰기", async () => {
    const userId = await getCurrentUserId();
    return (await withGuestTurns(userId, "other", 1, () => rewriteItem(userId, id, parsed.data.activityId)))
      ? new Response(null, { status: 202 })
      : errorResponse("지금은 다시 쓸 수 없습니다. 화면을 새로고침해 주세요.", 409);
  });
}
