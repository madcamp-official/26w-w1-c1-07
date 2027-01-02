import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { PoolClient } from "pg";
import { getPool } from "@/lib/db";

export const SESSION_COOKIE = "choroc_session";
export const SESSION_SECONDS = 60 * 60 * 24 * 30;

// 추측할 수 없는 무작위 값. 브라우저에는 이 값을, DB에는 해시를 둔다.
export const createToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

// 브라우저의 코드가 읽지 못하고(httpOnly), 다른 사이트가 보낸 요청에는 붙지 않는(sameSite) 쿠키
export const safeCookie = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});
export async function setSafeCookie(name: string, value: string, maxAge: number) {
  (await cookies()).set(name, value, safeCookie(maxAge));
}

// 계속 쓰는 사람의 로그인이 끊기지 않도록, 남은 기간이 절반보다 짧으면 다시 30일로 늘린다.
export async function extendSession(token: string) {
  const result = await getPool().query(
    `UPDATE sessions SET expires_at = now() + $2 * interval '1 second'
      WHERE token_hash = $1 AND expires_at > now()
        AND expires_at < now() + $2 / 2 * interval '1 second'`,
    [hashToken(token), SESSION_SECONDS],
  );
  return result.rowCount === 1;
}

export async function findUserIdByToken(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  const result = await getPool().query<{ userId: string }>(
    `SELECT user_id AS "userId" FROM sessions WHERE token_hash = $1 AND expires_at > now()`,
    [hashToken(token)],
  );
  return result.rows[0]?.userId ?? null;
}

// 로그인 기록을 만들고 쿠키를 보낸다.
export async function startSession(userId: string, client?: PoolClient) {
  const token = createToken();
  const db = client ?? getPool();
  await db.query("DELETE FROM sessions WHERE expires_at <= now()");
  await db.query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + $3 * interval '1 second')",
    [hashToken(token), userId, SESSION_SECONDS],
  );
  await setSafeCookie(SESSION_COOKIE, token, SESSION_SECONDS);
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await getPool().query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
  }
  store.delete(SESSION_COOKIE);
}
