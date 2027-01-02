import { getCurrentUserId } from "@/lib/current-user";
import { removeFriend } from "@/lib/forest";
import { errorResponse, handle, isId, noContent } from "@/lib/http";

// DELETE /api/friends/3: 내 둘러보기에서 뺀다.
export async function DELETE(_request: Request, { params }: RouteContext<"/api/friends/[id]">) {
  const { id } = await params;
  return handle("친구 빼기", async () =>
    isId(id) && (await removeFriend(await getCurrentUserId(), id))
      ? noContent()
      : errorResponse("친구를 찾을 수 없습니다.", 404),
  );
}
