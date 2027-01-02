import { withGuestTurns } from "@/lib/ai/limit";
import { getCurrentUserId } from "@/lib/current-user";
import { errorResponse, handle, isId, noContent } from "@/lib/http";
import { deleteUpload, retryUpload } from "@/lib/uploads";

type Context = RouteContext<"/api/uploads/[id]">;
const notFound = () => errorResponse("파일을 찾을 수 없습니다.", 404);

// POST /api/uploads/3: 읽지 못한 파일을 다시 읽는다.
export async function POST(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  return handle("다시 읽기", async () => {
    const userId = await getCurrentUserId();
    return (await withGuestTurns(userId, "other", 1, () => retryUpload(userId, id)))
      ? new Response(null, { status: 202 })
      : errorResponse("다시 읽을 수 없는 파일입니다. 파일을 새로 올려 주세요.", 409);
  });
}

// DELETE /api/uploads/3: 목록에서 지운다. 이미 수집한 활동은 남는다.
export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  return handle("삭제", async () =>
    (await deleteUpload(await getCurrentUserId(), id)) ? noContent() : notFound(),
  );
}
