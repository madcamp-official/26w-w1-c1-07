import { logError } from "@/lib/log";
import { errorResponse } from "@/lib/http";
import { logOut } from "@/lib/accounts";

// POST /api/auth/logout: 로그아웃한다. 게스트의 기록은 함께 지운다.
export async function POST() {
  try {
    await logOut();
    return new Response(null, { status: 204 });
  } catch (error) {
    logError("로그아웃 실패", error);
    return errorResponse("로그아웃하지 못했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }
}
