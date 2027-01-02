import { logError } from "@/lib/log";
import { after } from "next/server";
import { EditActivity, deleteActivity, saveActivity } from "@/lib/activities";
import { getCurrentUserId } from "@/lib/current-user";
import { errorResponse, invalidResponse, isId } from "@/lib/http";
import { refreshTraits } from "@/lib/traits";

const notFound = () => errorResponse("활동을 찾을 수 없습니다.", 404);

// PATCH /api/activities/3: 활동을 고친다.
export async function PATCH(request: Request, { params }: RouteContext<"/api/activities/[id]">) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  const parsed = EditActivity.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidResponse(parsed.error.issues);
  try {
    const userId = await getCurrentUserId();
    if (!(await saveActivity(userId, id, parsed.data))) return notFound();
    after(() => refreshTraits(userId));
    return new Response(null, { status: 204 });
  } catch (error) {
    logError("활동 수정 실패", error);
    return errorResponse("저장하지 못했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }
}

// DELETE /api/activities/3: 활동을 지운다. 일기와 이미 만든 문서의 글은 남는다.
export async function DELETE(_request: Request, { params }: RouteContext<"/api/activities/[id]">) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  try {
    const deleted = await deleteActivity(await getCurrentUserId(), id);
    return deleted ? new Response(null, { status: 204 }) : notFound();
  } catch (error) {
    logError("활동 삭제 실패", error);
    return errorResponse("삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }
}
