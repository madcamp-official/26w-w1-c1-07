import { withGuestTurns } from "@/lib/ai/limit";
import { getCurrentUserId } from "@/lib/current-user";
import { receiveFile } from "@/lib/files/open-file";
import { errorResponse, handle } from "@/lib/http";
import { createUpload } from "@/lib/uploads";

// POST /api/uploads: 파일을 받아 활동을 찾기 시작한다.
export function POST(request: Request) {
  return handle("파일 올리기", async () => {
    const userId = await getCurrentUserId();
    const { file } = await receiveFile(request);
    if ((await withGuestTurns(userId, "other", 1, () => createUpload(userId, file))) === "busy") {
      return errorResponse("읽고 있는 파일이 많습니다. 잠시 후 다시 올려 주세요.", 409);
    }
    return new Response(null, { status: 202 });
  });
}
