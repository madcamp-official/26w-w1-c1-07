import { z } from "zod";
import { withGuestTurns } from "@/lib/ai/limit";
import { getCurrentUserId } from "@/lib/current-user";
import { FileError, receiveFile } from "@/lib/files/open-file";
import { createForm } from "@/lib/forms/forms";
import { errorResponse, handle, invalidResponse } from "@/lib/http";

const text = (message: string) => z.string().trim().max(100, message).refine((v) => !v.includes("\0"));
const Body = z.object({
  targetJob: text("희망 직무는 100자까지 쓸 수 있습니다.").min(1, "희망 직무를 입력해 주세요."),
  company: text("회사 이름은 100자까지 쓸 수 있습니다."),
});

// POST /api/forms: 지원서 양식을 받아 내용을 채우기 시작한다.
export function POST(request: Request) {
  return handle("양식 올리기", async () => {
    const userId = await getCurrentUserId();
    const { file, form } = await receiveFile(request);
    const parsed = Body.safeParse({ targetJob: form.get("targetJob"), company: form.get("company") });
    if (!parsed.success) return invalidResponse(parsed.error.issues);
    const { format } = file;
    if (format === "hwp") {
      throw new FileError("HWP 파일은 한글에서 '다른 이름으로 저장'을 눌러 HWPX로 바꾼 뒤 올려 주세요.");
    }
    if (format !== "docx" && format !== "hwpx") {
      throw new FileError("양식은 워드(docx)와 한글(hwpx) 파일만 채울 수 있습니다.");
    }
    const { targetJob, company } = parsed.data;
    return (await withGuestTurns(userId, "document", 1, () =>
      createForm(userId, { ...file, format }, targetJob, company || null),
    )) === "ok"
      ? new Response(null, { status: 202 })
      : errorResponse("지금 채우고 있는 양식이 있습니다. 끝난 뒤 다시 올려 주세요.", 409);
  });
}
