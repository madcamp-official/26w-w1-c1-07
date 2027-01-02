import { getCurrentUserId } from "@/lib/current-user";
import { deleteGroupGoal } from "@/lib/forest";
import { errorResponse, handle, isId, noContent } from "@/lib/http";

export async function DELETE(_request: Request, { params }: RouteContext<"/api/group-goals/[id]">) {
  const { id } = await params;
  return handle("삭제", async () =>
    isId(id) && (await deleteGroupGoal(await getCurrentUserId(), id))
      ? noContent()
      : errorResponse("목표를 찾을 수 없습니다.", 404),
  );
}
