import { checkSpending } from "@/lib/ai/budget";
import { getCurrentUserId } from "@/lib/current-user";
import { retryDoc } from "@/lib/documents";
import { errorResponse, handle, isId } from "@/lib/http";

// POST /api/documents/2/retry: 실패한 단계부터 다시 시작한다.
export async function POST(_request: Request, { params }: RouteContext<"/api/documents/[id]/retry">) {
  const { id } = await params;
  if (!isId(id)) return errorResponse("문서를 찾을 수 없습니다.", 404);
  return handle("다시 시도", async () => {
    const userId = await getCurrentUserId();
    await checkSpending(userId);
    return (await retryDoc(userId, id))
      ? new Response(null, { status: 202 })
      : errorResponse("다시 시작할 작업이 없습니다. 화면을 새로고침해 주세요.", 409);
  });
}
