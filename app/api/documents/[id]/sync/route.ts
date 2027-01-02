import { withGuestTurns } from "@/lib/ai/limit";
import { getCurrentUserId } from "@/lib/current-user";
import { syncDoc } from "@/lib/documents";
import { errorResponse, handle, isId } from "@/lib/http";

// POST /api/documents/2/sync: 고친 활동에 맞춰 새 글을 미리 보기로 쓴다.
export async function POST(_request: Request, { params }: RouteContext<"/api/documents/[id]/sync">) {
  const { id } = await params;
  return handle("동기화", async () => {
    const userId = await getCurrentUserId();
    return isId(id) && (await withGuestTurns(userId, "other", 1, () => syncDoc(userId, id)))
      ? new Response(null, { status: 202 })
      : errorResponse("동기화할 내용이 없습니다. 화면을 새로고침해 주세요.", 409);
  });
}
