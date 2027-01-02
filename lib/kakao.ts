import "server-only";
import { z } from "zod";

// 로그인을 마친 뒤 돌아올 주소. 카카오에 등록한 주소와 한 글자도 다르면 안 된다.
const getRedirectUri = () =>
  new URL("/api/auth/kakao/callback", process.env.APP_URL || "http://localhost:3000").href;

export const isKakaoReady = () => Boolean(process.env.KAKAO_REST_API_KEY);

export function getKakaoLoginUrl(state: string) {
  const url = new URL("https://kauth.kakao.com/oauth/authorize");
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: process.env.KAKAO_REST_API_KEY ?? "",
    redirect_uri: getRedirectUri(),
    state,
  }).toString();
  return url.href;
}

async function readJson(response: Response) {
  // 응답에 토큰이 있을 수 있으므로 내용은 기록하지 않고 상태 번호만 남긴다.
  if (!response.ok) throw new Error(`카카오 응답 오류: ${response.status}`);
  return response.json();
}

// 카카오가 보낸 일회용 코드를 토큰으로 바꾸고, 그 토큰으로 회원 번호를 읽는다.
export async function getKakaoUserId(code: string): Promise<string> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: process.env.KAKAO_REST_API_KEY ?? "",
    redirect_uri: getRedirectUri(),
    code,
  });
  if (process.env.KAKAO_CLIENT_SECRET) body.set("client_secret", process.env.KAKAO_CLIENT_SECRET);
  const token = z.object({ access_token: z.string() }).parse(
    await fetch("https://kauth.kakao.com/oauth/token", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(10_000),
    }).then(readJson),
  );
  const user = z.object({ id: z.number().int().positive() }).parse(
    await fetch("https://kapi.kakao.com/v2/user/me", {
      headers: { Authorization: `Bearer ${token.access_token}` },
      signal: AbortSignal.timeout(10_000),
    }).then(readJson),
  );
  return String(user.id);
}
