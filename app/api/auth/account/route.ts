import { logError } from "@/lib/log";
import { deleteAccount } from "@/lib/accounts";
import { getCurrentUserId } from "@/lib/current-user";
import { errorResponse } from "@/lib/http";

// DELETE /api/auth/account: 탈퇴한다. 모든 기록이 함께 지워진다.
export async function DELETE() {
  try {
    await deleteAccount(await getCurrentUserId());
    return new Response(null, { status: 204 });
  } catch (error) {
    logError("탈퇴 실패", error);
    return errorResponse("탈퇴하지 못했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }
}
