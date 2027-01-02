import { logError } from "@/lib/log";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { completeLogin } from "@/lib/accounts";
import { findCurrentUserId } from "@/lib/current-user";
import { getKakaoUserId } from "@/lib/kakao";
import type { LoginMessage } from "@/lib/login-rules";

// GET /api/auth/kakao/callback: 카카오에서 로그인을 마치면 이 주소로 돌아온다.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const store = await cookies();
  const state = store.get("choroc_kakao_state")?.value;
  store.delete("choroc_kakao_state"); // 한 번만 쓸 수 있다.

  let next: string;
  try {
    const code = params.get("code");
    // state가 다르면 다른 사람이 만든 링크를 눌러 들어온 것일 수 있다.
    if (!state || params.get("state") !== state) next = await goBack("failed");
    else if (params.get("error") === "access_denied") next = await goBack("cancelled");
    else if (!code) next = await goBack("failed");
    else next = await completeLogin("kakao", await getKakaoUserId(code));
  } catch (error) {
    logError("카카오 로그인 실패", error);
    next = "/login?message=failed";
  }
  redirect(next);
}

// 로그인 수단을 연결하던 중이었으면 내 정보로, 아니면 로그인 화면으로 돌아간다.
async function goBack(message: LoginMessage) {
  return `${(await findCurrentUserId()) ? "/profile" : "/login"}?message=${message}`;
}
