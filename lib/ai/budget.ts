import "server-only";
import { LimitError, isGuestSql } from "@/lib/ai/guest";
import { costOf } from "@/lib/ai/models";
import { getPool } from "@/lib/db";
import { logError } from "@/lib/log";

// 서비스 전체가 하루에 쓸 수 있는 금액(달러). 게스트는 얼마든지 새로 만들 수 있으므로,
// 게스트가 한도를 모두 써서 로그인한 사람까지 막지 않도록 절반만 쓰게 한다.
const GUEST_SHARE = 0.5;
const DEFAULT_BUDGET = 5;

function dailyBudget() {
  const value = Number(process.env.AI_DAILY_BUDGET || DEFAULT_BUDGET);
  return Number.isFinite(value) && value >= 0 ? value : DEFAULT_BUDGET;
}

const TODAY = "(now() AT TIME ZONE 'Asia/Seoul')::date";
// 그사이 나가서 찾을 수 없는 사람은 게스트로 본다.
const IS_GUEST = `COALESCE((SELECT ${isGuestSql("u")} FROM users u WHERE u.id = $1), true)`;

export async function hasBudget(userId: string, ratio = 1) {
  const result = await getPool().query<{ guest: boolean; total: number; guests: number }>(
    `SELECT ${IS_GUEST} AS guest, COALESCE(sum(dollars), 0)::float AS total,
            COALESCE(sum(dollars) FILTER (WHERE s.guest), 0)::float AS guests
       FROM ai_daily_spend s WHERE day = ${TODAY}`,
    [userId],
  );
  const { guest, total, guests } = result.rows[0];
  const budget = dailyBudget() * ratio;
  return total < budget && (!guest || guests < budget * GUEST_SHARE);
}

// AI를 쓰기 전에 오늘의 한도가 남았는지 본다.
export async function checkSpending(userId: string, ratio = 1) {
  if (await hasBudget(userId, ratio)) return;
  throw new LimitError("오늘 초록이 쓸 수 있는 AI를 모두 썼습니다. 내일 다시 시도해 주세요.");
}

export async function addSpending(userId: string, model: string, input: number, output: number) {
  const dollars = costOf(model, input, output);
  if (dollars === 0) return;
  await getPool()
    .query(
      `INSERT INTO ai_daily_spend AS s (day, guest, dollars) VALUES (${TODAY}, ${IS_GUEST}, $2)
       ON CONFLICT (day, guest) DO UPDATE SET dollars = s.dollars + excluded.dollars`,
      [userId, dollars],
    )
    .catch((error) => logError("AI 사용 금액을 남기지 못함", error));
}
