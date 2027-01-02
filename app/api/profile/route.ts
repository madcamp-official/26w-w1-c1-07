import { logError } from "@/lib/log";
import { after } from "next/server";
import { getCurrentUserId } from "@/lib/current-user";
import { errorResponse, invalidResponse } from "@/lib/http";
import { ProfileInput, saveProfile } from "@/lib/profile";
import { refreshTraits } from "@/lib/traits";

// PUT /api/profile: 내 정보를 보낸 내용으로 바꿔 저장한다.
export async function PUT(request: Request) {
  const parsed = ProfileInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidResponse(parsed.error.issues);
  try {
    const userId = await getCurrentUserId();
    await saveProfile(userId, parsed.data);
    after(() => refreshTraits(userId)); // 희망 직무가 바뀌었으면 직무 적합성을 다시 계산한다.
    return new Response(null, { status: 204 });
  } catch (error) {
    logError("내 정보 저장 실패", error);
    return errorResponse("저장하지 못했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }
}
