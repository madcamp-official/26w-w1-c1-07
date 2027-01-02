import { startAnalysis } from "@/lib/analysis";
import { withGuestTurns } from "@/lib/ai/limit";
import { getCurrentUserId } from "@/lib/current-user";
import { errorResponse, handle, isId } from "@/lib/http";

// POST /api/diaries/5/analysis: 5번 일기에서 활동을 찾는다. 결과를 기다리지 않고 바로 답한다.
export async function POST(
  _request: Request,
  { params }: RouteContext<"/api/diaries/[id]/analysis">,
) {
  const { id } = await params;
  if (!isId(id)) return errorResponse("일기를 찾을 수 없습니다.", 404);
  return handle("분석", async () => {
    const userId = await getCurrentUserId();
    return (await withGuestTurns(userId, "other", 1, () => startAnalysis(userId, id)))
      ? new Response(null, { status: 202 })
      : errorResponse("지금은 이 일기를 분석할 수 없습니다.", 409);
  });
}
