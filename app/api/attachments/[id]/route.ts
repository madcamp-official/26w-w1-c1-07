import { deleteAttachment, getAttachment } from "@/lib/attachments";
import { getCurrentUserId } from "@/lib/current-user";
import { fileResponse } from "@/lib/files/open-file";
import { errorResponse, handle, isId, noContent } from "@/lib/http";

type Context = RouteContext<"/api/attachments/[id]">;
const notFound = () => errorResponse("파일을 찾을 수 없습니다.", 404);

// GET /api/attachments/2: 붙인 파일을 내려받는다.
export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  return handle("내려받기", async () => {
    const file = await getAttachment(await getCurrentUserId(), id);
    return file ? fileResponse(file.data, file.name, file.format) : notFound();
  });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  return handle("삭제", async () =>
    (await deleteAttachment(await getCurrentUserId(), id)) ? noContent() : notFound(),
  );
}
