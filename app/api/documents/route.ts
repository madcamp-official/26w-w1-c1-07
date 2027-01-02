import { withGuestTurns } from "@/lib/ai/limit";
import { getCurrentUserId } from "@/lib/current-user";
import { CREATE_ERRORS, DocBody } from "@/lib/document-input";
import { createDoc } from "@/lib/documents";
import { errorResponse, handle, invalidResponse } from "@/lib/http";

// POST /api/documents: 문서를 만들기 시작한다. 먼저 활동을 나누고 질문을 만든다.
export async function POST(request: Request) {
  const parsed = DocBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidResponse(parsed.error.issues);
  return handle("문서 시작", async () => {
    const userId = await getCurrentUserId();
    const result = await withGuestTurns(userId, "document", 1, () => createDoc(userId, parsed.data));
    return typeof result === "string"
      ? errorResponse(CREATE_ERRORS[result], 409)
      : Response.json(result, { status: 202 });
  });
}
