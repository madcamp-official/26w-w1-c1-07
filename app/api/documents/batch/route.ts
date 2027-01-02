import { withGuestTurns } from "@/lib/ai/limit";
import { getCurrentUserId } from "@/lib/current-user";
import { CREATE_ERRORS, DocBatchBody } from "@/lib/document-input";
import { createDocs } from "@/lib/documents";
import { errorResponse, handle, invalidResponse } from "@/lib/http";

// POST /api/documents/batch: 여러 기업의 맞춤 문서를 한꺼번에 만들기 시작한다.
export async function POST(request: Request) {
  const parsed = DocBatchBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidResponse(parsed.error.issues);
  return handle("문서 시작", async () => {
    const { type, language, companies } = parsed.data;
    const userId = await getCurrentUserId();
    const result = await withGuestTurns(userId, "document", companies.length, () =>
      createDocs(
        userId,
        companies.map((company) => ({ type, language, ...company })),
      ),
    );
    return result === "ok"
      ? new Response(null, { status: 202 })
      : errorResponse(CREATE_ERRORS[result], 409);
  });
}
