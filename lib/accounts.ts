import "server-only";
import { cookies } from "next/headers";
import type { PoolClient } from "pg";
import { isGuestSql } from "@/lib/ai/limit";
import { findCurrentUserId } from "@/lib/current-user";
import { getPool, withTransaction } from "@/lib/db";
import demo from "@/lib/demo/data.json";
import { DELETE_DEMO_GROUPS, seedNeighbors } from "@/lib/demo/neighbors";
import { seedDemo } from "@/lib/demo/seed";
import { hideLoginId } from "@/lib/login-id";
import type { Provider } from "@/lib/login-rules";
import { createNickname } from "@/lib/nicknames";
import { createToken, endSession, hashToken, setSafeCookie, startSession } from "@/lib/sessions";
import { TERMS_VERSION } from "@/lib/terms";

const SIGNUP_COOKIE = "choroc_signup";
const SIGNUP_SECONDS = 60 * 15;

// 카카오나 Firebase가 본인임을 확인해 준 뒤에 부른다. 다음에 보여 줄 화면의 주소를 돌려준다.
// id는 카카오 회원 번호나 전화번호이다. 저장하지 않고, 같은 사람인지 알아볼 값으로 바꿔서만 쓴다.
export async function completeLogin(provider: Provider, id: string): Promise<string> {
  const loginHash = hideLoginId(provider, id);
  const currentUserId = await findCurrentUserId();
  const found = await getPool().query<{ userId: string }>(
    `SELECT user_id AS "userId" FROM user_logins WHERE provider = $1 AND login_hash = $2`,
    [provider, loginHash],
  );
  const ownerId = found.rows[0]?.userId;

  // 1. 이미 로그인한 상태면 지금 계정에 로그인 수단을 더한다.
  if (currentUserId) {
    if (ownerId) return `/profile?message=${ownerId === currentUserId ? "linked" : "used"}`;
    const linked = await getPool().query(
      `INSERT INTO user_logins (provider, login_hash, user_id) VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING`,
      [provider, loginHash, currentUserId],
    );
    return `/profile?message=${linked.rowCount === 1 ? "linked" : "already"}`;
  }

  // 2. 가입한 사람이면 로그인한다.
  if (ownerId) {
    await startSession(ownerId);
    return "/";
  }

  // 3. 처음 온 사람이면 약관에 동의할 때까지 확인 결과만 잠시 적어 둔다.
  const token = createToken();
  await getPool().query("DELETE FROM pending_signups WHERE expires_at <= now()");
  await getPool().query(
    `INSERT INTO pending_signups (token_hash, provider, login_hash, expires_at)
     VALUES ($1, $2, $3, now() + $4 * interval '1 second')`,
    [hashToken(token), provider, loginHash, SIGNUP_SECONDS],
  );
  await setSafeCookie(SIGNUP_COOKIE, token, SIGNUP_SECONDS);
  return "/signup";
}

// 약관에 동의한 사람의 계정을 만들고 로그인한다. 확인 결과가 없거나 오래됐으면 false를 돌려준다.
export async function signUp(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(SIGNUP_COOKIE)?.value;
  if (!token) return false;
  const created = await withTransaction(async (client) => {
    // 지우면서 꺼내므로, 버튼을 두 번 눌러도 계정은 하나만 생긴다.
    const pending = await client.query<{ provider: string; id: string }>(
      `DELETE FROM pending_signups WHERE token_hash = $1 AND expires_at > now()
       RETURNING provider, login_hash AS id`,
      [hashToken(token)],
    );
    const identity = pending.rows[0];
    if (!identity) return false;
    // 다른 창에서 먼저 가입을 마쳤으면 계정을 또 만들지 않는다.
    const taken = await client.query(
      "SELECT 1 FROM user_logins WHERE provider = $1 AND login_hash = $2",
      [identity.provider, identity.id],
    );
    if (taken.rowCount) return false;

    const userId = await createUser(client);
    await client.query(
      "INSERT INTO user_logins (provider, login_hash, user_id) VALUES ($1, $2, $3)",
      [identity.provider, identity.id, userId],
    );
    await startSession(userId, client);
    return true;
  });
  store.delete(SIGNUP_COOKIE);
  return created;
}

// 아무 정보도 받지 않고 시작한다. 이 브라우저의 로그인 쿠키가 기록을 여는 유일한 열쇠이다.
export async function startAsGuest() {
  await withTransaction(async (client) => startSession(await createUser(client), client));
}

// 기록이 채워진 예시 계정으로 시작한다. 한 계정을 여럿이 쓰면 서로의 일기를 보거나 지울 수 있으므로,
// 누를 때마다 같은 내용의 게스트를 새로 만든다. 파일에 넣을 예시 이름과 연락처를 돌려준다.
export async function startAsDemo() {
  await withTransaction(async (client) => {
    const userId = await createUser(client);
    await seedDemo(client, userId);
    await seedNeighbors(client, userId);
    await startSession(userId, client);
  });
  return demo.contact;
}

async function createUser(client: PoolClient) {
  const user = await client.query<{ id: string }>(
    "INSERT INTO users (nickname, agreed_at, terms_version) VALUES ($1, now(), $2) RETURNING id",
    [createNickname(), TERMS_VERSION],
  );
  return user.rows[0].id;
}

export async function getAccount(userId: string) {
  const result = await getPool().query<{ nickname: string; guest: boolean; providers: Provider[] }>(
    `SELECT nickname, ${isGuestSql("users")} AS guest, ARRAY(SELECT provider FROM user_logins WHERE user_id = users.id) AS providers
       FROM users WHERE id = $1`,
    [userId],
  );
  return result.rows[0] ?? null;
}

// 로그아웃. 게스트는 다시 들어올 방법이 없으므로 기록도 함께 지운다.
export async function logOut() {
  const userId = await findCurrentUserId();
  if (userId) {
    await getPool().query(`DELETE FROM users WHERE id = $1 AND ${isGuestSql("users")}`, [userId]);
    await getPool().query(DELETE_DEMO_GROUPS);
  }
  await endSession();
}

// 탈퇴. 일기, 활동, 문서, 로그인 기록은 사용자와 함께 지워진다(ON DELETE CASCADE).
export async function deleteAccount(userId: string) {
  await getPool().query("DELETE FROM users WHERE id = $1", [userId]);
  await getPool().query(DELETE_DEMO_GROUPS);
  await endSession();
}
