import "server-only";
import { checkSpending, hasBudget } from "@/lib/ai/budget";
import { LimitError, isGuestSql } from "@/lib/ai/guest";
import { getPool } from "@/lib/db";

export { LimitError, isGuestSql };

// 게스트 한 사람이 시작부터 나갈 때까지 쓸 수 있는 횟수. 날짜가 바뀌거나 지워도 다시 채우지 않는다.
export const GUEST_LIMITS = {
  // 일기 저장. 저장할 때의 첫 분석까지 1번이다.
  diary: { max: 10, column: "guest_diaries", name: "일기 저장을" },
  // 문서 만들기와 양식 채우기. 질문, 글쓰기, 실패한 뒤 다시 시도하기까지 1번이다.
  document: { max: 3, column: "guest_documents", name: "문서 만들기를" },
  // 파일 읽기, 활동 추천, 고친 일기 분석, 만든 문서 다시 쓰기
  other: { max: 5, column: "guest_others", name: "파일 읽기, 추천, 다시 쓰기를" },
} as const;
type Kind = keyof typeof GUEST_LIMITS;
// 활동의 특성을 정하는 작은 작업은 따로 센다.
const GUEST_CLASSIFY = 20;

// 게스트의 횟수를 먼저 빼고 일을 시작한다. 시작하지 못했으면 돌려준다.
// 로그인한 사람은 횟수를 제한하지 않고, 서비스 전체의 하루 한도만 함께 지킨다.
export async function withGuestTurns<T>(
  userId: string,
  kind: Kind,
  turns: number,
  start: () => Promise<T>,
) {
  // 일기는 AI를 쓸 수 없는 날에도 저장할 수 있어야 한다.
  if (kind !== "diary") await checkSpending(userId);
  const taken = await takeTurns(userId, kind, turns);
  let started = false;
  try {
    const result = await start();
    started = result === true || result === "ok" || (typeof result === "object" && result !== null);
    return result;
  } finally {
    if (taken && !started) {
      const { column } = GUEST_LIMITS[kind];
      await getPool().query(`UPDATE users SET ${column} = ${column} - $2 WHERE id = $1`, [
        userId,
        turns,
      ]);
    }
  }
}

// 횟수를 뺐으면 true, 게스트가 아니면 false를 돌려준다.
async function takeTurns(userId: string, kind: Kind, turns: number): Promise<boolean> {
  const { max, column, name } = GUEST_LIMITS[kind];
  // 확인과 변경을 SQL 하나로 처리해, 동시에 여러 번 눌러도 한도를 넘지 않는다.
  const taken = await getPool().query(
    `UPDATE users SET ${column} = ${column} + $2
      WHERE id = $1 AND ${isGuestSql("users")} AND ${column} + $2 <= $3`,
    [userId, turns, max],
  );
  if (taken.rowCount === 1) return true;
  const guest = await getPool().query(`SELECT 1 FROM users WHERE id = $1 AND ${isGuestSql("users")}`, [
    userId,
  ]);
  if (guest.rowCount === 0) return false;
  throw new LimitError(
    `게스트는 ${name} 모두 ${max}번까지 할 수 있습니다. 내 정보에서 로그인 수단을 연결하면 기록을 그대로 두고 계속 쓸 수 있어요.`,
  );
}

export async function canClassify(userId: string) {
  if (!(await hasBudget(userId))) return false;
  const result = await getPool().query<{ allowed: boolean }>(
    `SELECT NOT ${isGuestSql("u")} OR (
              SELECT count(*) FROM ai_runs r WHERE r.user_id = u.id AND r.step = 'classify'
            ) < ${GUEST_CLASSIFY} AS allowed
       FROM users u WHERE u.id = $1`,
    [userId],
  );
  return result.rows[0]?.allowed ?? false;
}
