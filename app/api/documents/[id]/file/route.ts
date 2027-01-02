import { getCurrentUserId } from "@/lib/current-user";
import { getDocFacts } from "@/lib/document-facts";
import { docLabel } from "@/lib/document-rules";
import { getDoc } from "@/lib/documents";
import { isExportFormat } from "@/lib/export/blocks";
import { documentContent } from "@/lib/export/document";
import { exportFile } from "@/lib/export/file";
import { errorResponse, handle, isId, readBody } from "@/lib/http";
import { ContactInput } from "@/lib/profile";

// POST /api/documents/2/file?format=hwpx: 완성한 문서를 파일로 내려받는다.
// 이름과 연락처는 서버에 없으므로 요청에 담아 받는다. 주소에는 기록이 남을 수 있어 본문으로 받는다.
export async function POST(request: Request, { params }: RouteContext<"/api/documents/[id]/file">) {
  const { id } = await params;
  const format = new URL(request.url).searchParams.get("format");
  if (!isExportFormat(format)) return errorResponse("파일 형식을 골라 주세요.", 400);
  return handle("파일 만들기", async () => {
    const { data: contact, error } = await readBody(request, ContactInput);
    if (error) return error;
    const userId = await getCurrentUserId();
    const doc = isId(id) ? await getDoc(userId, id) : null;
    if (!doc) return errorResponse("문서를 찾을 수 없습니다.", 404);
    if (doc.status !== "done") return errorResponse("아직 완성되지 않았습니다.", 409);
    const content = documentContent(doc, await getDocFacts(userId, doc), contact);
    const name = [docLabel(doc), doc.company, doc.targetJob].filter(Boolean).join("_");
    return exportFile(content, name, format);
  });
}
