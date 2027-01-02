import { z } from "zod";
import { withGuestTurns } from "@/lib/ai/limit";
import { getCurrentUserId } from "@/lib/current-user";
import { errorResponse, handle, readBody, shortText } from "@/lib/http";
import { MAX_PROMPT_LENGTH } from "@/lib/plan-rules";
import { startRecommendation } from "@/lib/recommendations";

const Body = z.object({ prompt: shortText("원하는 활동을", MAX_PROMPT_LENGTH) });

// POST /api/recommendations: 어울리는 활동을 웹에서 찾기 시작한다.
export function POST(request: Request) {
  return handle("추천", async () => {
    const { data, error } = await readBody(request, Body);
    if (error) return error;
    const userId = await getCurrentUserId();
    return (await withGuestTurns(userId, "other", 1, () => startRecommendation(userId, data.prompt)))
      ? new Response(null, { status: 202 })
      : errorResponse("지금 찾고 있습니다. 잠시만 기다려 주세요.", 409);
  });
}
