import { logError } from "@/lib/log";
import { after } from "next/server";
import { EditActivity, saveActivity } from "@/lib/activities";
import { getCurrentUserId } from "@/lib/current-user";
import { errorResponse, invalidResponse } from "@/lib/http";
import { refreshTraits } from "@/lib/traits";

// POST /api/activities: 활동을 직접 추가한다.
export async function POST(request: Request) {
  const parsed = EditActivity.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidResponse(parsed.error.issues);
  try {
    const userId = await getCurrentUserId();
    await saveActivity(userId, null, parsed.data);
    after(() => refreshTraits(userId)); // 특성과 종류는 저장한 뒤에 AI가 정한다.
    return new Response(null, { status: 201 });
  } catch (error) {
    logError("활동 추가 실패", error);
    return errorResponse("저장하지 못했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }
}
