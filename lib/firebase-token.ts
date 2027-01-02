import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";

// Google이 공개한 열쇠. 토큰의 서명이 진짜인지 확인할 때 쓴다.
const googleKeys = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);
const MAX_AGE_SECONDS = 60 * 5;

const Claims = z.object({
  phone_number: z.string().regex(/^\+\d{8,15}$/),
  auth_time: z.number(),
  // 이 프로젝트에서 다른 로그인 방식을 켜더라도 전화번호로 인증한 사람만 받는다.
  firebase: z.object({ sign_in_provider: z.literal("phone") }),
});

// 브라우저가 보낸 토큰을 검사하고 확인된 전화번호를 돌려준다. 가짜거나 오래됐으면 오류를 낸다.
export async function getVerifiedPhone(idToken: string): Promise<string> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error("Firebase 설정이 없습니다.");
  const { payload } = await jwtVerify(idToken, googleKeys, {
    algorithms: ["RS256"],
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
  });
  const claims = Claims.parse(payload);
  const age = Date.now() / 1000 - claims.auth_time;
  if (age > MAX_AGE_SECONDS || age < -60) throw new Error("인증한 지 오래된 토큰입니다.");
  return claims.phone_number;
}

// 번호를 확인했으므로 Firebase에 만들어진 회원과 전화번호를 지운다.
// 지우지 못해도 로그인은 계속한다. 다음에 로그인할 때 같은 회원을 다시 지운다.
export async function forgetFirebaseUser(idToken: string) {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${process.env.NEXT_PUBLIC_FIREBASE_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
          signal: AbortSignal.timeout(5_000),
        },
      );
      if (response.ok) return;
      console.error(`Firebase 회원 삭제 실패 (${attempt}번째): ${response.status}`);
    } catch {
      console.error(`Firebase 회원 삭제 실패 (${attempt}번째): 연결하지 못함`);
    }
  }
}
