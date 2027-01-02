import { getCurrentUserId } from "@/lib/current-user";
import { leaveGroup } from "@/lib/forest";
import { errorResponse, handle, isId, noContent } from "@/lib/http";

// DELETE /api/groups/2: 그룹에서 나간다. 마지막 사람이 나가면 그룹이 없어진다.
export async function DELETE(_request: Request, { params }: RouteContext<"/api/groups/[id]">) {
  const { id } = await params;
  return handle("그룹 나가기", async () =>
    isId(id) && (await leaveGroup(await getCurrentUserId(), id))
      ? noContent()
      : errorResponse("그룹을 찾을 수 없습니다.", 404),
  );
}
