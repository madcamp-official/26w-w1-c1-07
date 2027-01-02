import { checkSpending } from "@/lib/ai/budget";
import { getCurrentUserId } from "@/lib/current-user";
import { retryForm } from "@/lib/forms/forms";
import { errorResponse, handle, isId } from "@/lib/http";

// POST /api/forms/1/retry: 채우지 못한 양식을 다시 채운다.
export async function POST(_request: Request, { params }: RouteContext<"/api/forms/[id]/retry">) {
  const { id } = await params;
  return handle("다시 시도", async () => {
    const userId = await getCurrentUserId();
    await checkSpending(userId);
    return isId(id) && (await retryForm(userId, id))
      ? new Response(null, { status: 202 })
      : errorResponse("다시 시도할 수 없습니다. 화면을 새로고침해 주세요.", 409);
  });
}
