import { getCurrentUserId } from "@/lib/current-user";
import { fileResponse } from "@/lib/files/open-file";
import { downloadForm } from "@/lib/forms/forms";
import { errorResponse, handle, isId, readBody } from "@/lib/http";
import { ContactInput } from "@/lib/profile";

// POST /api/forms/1/file: 내용을 채운 양식을 내려받는다. 이름과 연락처는 요청에 담아 받는다.
export async function POST(request: Request, { params }: RouteContext<"/api/forms/[id]/file">) {
  const { id } = await params;
  return handle("파일 만들기", async () => {
    const { data: contact, error } = await readBody(request, ContactInput);
    if (error) return error;
    const file = isId(id) ? await downloadForm(await getCurrentUserId(), id, contact) : null;
    return file
      ? fileResponse(file.data, `작성_${file.name}`, file.format)
      : errorResponse("양식을 찾을 수 없습니다.", 404);
  });
}
