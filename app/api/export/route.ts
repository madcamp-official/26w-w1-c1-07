import { connection } from "next/server";
import { getCurrentUserId } from "@/lib/current-user";
import { isExportFormat } from "@/lib/export/blocks";
import { exportFile } from "@/lib/export/file";
import { recordsContent } from "@/lib/export/records";
import { errorResponse, handle } from "@/lib/http";

// GET /api/export?format=pdf: 저장한 기록 전체를 파일로 내려받는다.
export async function GET(request: Request) {
  await connection(); // 미리 만들어 두지 않고 요청이 올 때마다 실행한다.
  return handle("내보내기", async () => {
    const format = new URL(request.url).searchParams.get("format");
    if (!isExportFormat(format)) return errorResponse("파일 형식을 골라 주세요.", 400);
    return exportFile(await recordsContent(await getCurrentUserId()), "초록_나의 기록", format);
  });
}
