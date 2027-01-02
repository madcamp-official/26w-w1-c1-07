import { logError } from "@/lib/log";
import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_SECONDS,
  extendSession,
  findUserIdByToken,
  safeCookie,
} from "@/lib/sessions";

// 로그인하지 않아도 열 수 있는 주소
const PUBLIC = new Set([
  "/login",
  "/signup",
  "/tour",
  "/terms",
  "/privacy",
  "/api/auth/kakao",
  "/api/auth/kakao/callback",
  "/api/auth/phone",
  "/api/auth/password",
  "/api/auth/password/signup",
  "/api/auth/signup",
  "/api/auth/guest",
  "/api/auth/demo",
  "/api/auth/dev",
]);

// 모든 요청은 화면이나 API에 닿기 전에 이 함수를 지난다.
// 여기서 빠뜨려도 데이터가 새지 않도록 getCurrentUserId에서 한 번 더 확인한다.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");
  const isEntrance = pathname === "/login" || pathname === "/signup";
  if (PUBLIC.has(pathname) && !isEntrance) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  let userId: string | null;
  let extended = false;
  try {
    userId = await findUserIdByToken(token);
    if (userId && token) extended = await extendSession(token);
  } catch (error) {
    logError("로그인 확인 실패", error);
    return isApi
      ? Response.json({ error: "잠시 후 다시 시도해 주세요." }, { status: 503 })
      : new Response("서버에 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
  }

  if (isEntrance) {
    return userId ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  }
  if (userId) {
    const response = NextResponse.next();
    // 로그아웃은 쿠키를 지우므로 그때는 다시 보내지 않는다.
    if (extended && token && !pathname.startsWith("/api/auth/")) {
      response.cookies.set(SESSION_COOKIE, token, safeCookie(SESSION_SECONDS));
    }
    return response;
  }
  return isApi
    ? Response.json({ error: "로그인이 필요합니다. 다시 로그인해 주세요." }, { status: 401 })
    : NextResponse.redirect(new URL("/login", request.url));
}

// 화면을 꾸미는 파일처럼 누구나 받아도 되는 것은 검사하지 않는다.
export const config = { matcher: ["/((?!_next/|favicon.ico).*)"] };
