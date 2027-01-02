import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getKakaoLoginUrl, isKakaoReady } from "@/lib/kakao";
import { createToken, setSafeCookie } from "@/lib/sessions";

// GET /api/auth/kakao: 카카오 로그인 화면으로 보낸다.
export async function GET() {
  await connection(); // 빌드할 때의 결과로 고정하지 않고, 요청이 올 때마다 실행한다.
  if (!isKakaoReady()) redirect("/login?message=failed");
  // 돌아온 요청이 이 브라우저에서 시작한 것인지 확인할 무작위 값
  const state = createToken();
  await setSafeCookie("choroc_kakao_state", state, 60 * 10);
  redirect(getKakaoLoginUrl(state));
}
