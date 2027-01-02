import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { SESSION_COOKIE, findUserIdByToken } from "@/lib/sessions";

// 로그인한 사용자의 번호. 로그인하지 않았으면 null이다.
// cache: 한 화면을 그리는 동안 여러 번 불러도 DB는 한 번만 읽는다.
export const findCurrentUserId = cache(async () =>
  findUserIdByToken((await cookies()).get(SESSION_COOKIE)?.value),
);

// 로그인해야 쓸 수 있는 곳에서 부른다. proxy.ts가 먼저 막지만, 데이터를 읽기 직전에 한 번 더 확인한다.
export async function getCurrentUserId(): Promise<string> {
  const userId = await findCurrentUserId();
  if (!userId) throw new Error("로그인하지 않았습니다.");
  return userId;
}
