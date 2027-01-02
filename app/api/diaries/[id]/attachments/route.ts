import { MAX_ATTACHMENTS, addAttachment } from "@/lib/attachments";
import { getCurrentUserId } from "@/lib/current-user";
import { getDiary } from "@/lib/diaries";
import { receiveFile } from "@/lib/files/open-file";
import { errorResponse, handle, isId } from "@/lib/http";

// POST /api/diaries/5/attachments: 일기에 사진이나 파일을 붙인다.
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/diaries/[id]/attachments">,
) {
  const { id } = await params;
  return handle("첨부", async () => {
    const userId = await getCurrentUserId();
    if (!isId(id) || !(await getDiary(userId, id))) {
      return errorResponse("일기를 찾을 수 없습니다.", 404);
    }
    const { file } = await receiveFile(request);
    return (await addAttachment(userId, id, file))
      ? new Response(null, { status: 201 })
      : errorResponse(`일기 하나에 ${MAX_ATTACHMENTS}개까지 붙일 수 있습니다.`, 409);
  });
}
