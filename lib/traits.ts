import "server-only";
import { logError } from "@/lib/log";
import { TRAITS } from "@/lib/activity-rules";
import { classifyActivities } from "@/lib/ai/classify-activities";
import { canClassify } from "@/lib/ai/limit";
import { getPool } from "@/lib/db";
import type { Trait } from "@/lib/tree-rules";

const JOB = "COALESCE((SELECT target_job FROM profiles WHERE user_id = a.user_id), '')";
// 아직 특성을 정하지 않았거나, 그 뒤에 활동이나 희망 직무가 바뀐 활동
const OUTDATED = `a.withdrawn_at IS NULL
  AND (a.traits_at IS NULL OR a.traits_at <> a.updated_at OR a.job_fit_for IS DISTINCT FROM ${JOB})`;

type Row = { id: string; updatedAt: string; job: string; text: string };

// 활동의 특성, 종류, 직무 적합성을 AI로 정한다. 응답을 보낸 뒤 after()에서 부른다.
export async function refreshTraits(userId: string) {
  if (!(await canClassify(userId))) return;
  // 처리하는 동안 바뀐 활동이 있으면 한 번 더 돈다.
  for (let round = 0; round < 5; round += 1) {
    // 먼저 맡았다고 표시해, 같은 활동을 두 번 부르지 않게 한다.
    const claimed = await getPool().query<Row>(
      `UPDATE activities a SET traits_run = now()
        WHERE a.id IN (SELECT a.id FROM activities a
                        WHERE a.user_id = $1 AND ${OUTDATED}
                          AND (a.traits_run IS NULL OR a.traits_run < now() - interval '3 minutes')
                        ORDER BY a.id LIMIT 40 FOR UPDATE SKIP LOCKED)
        RETURNING a.id, a.updated_at::text AS "updatedAt", ${JOB} AS job,
                  concat_ws(E'\\n', a.title, '기술: ' || array_to_string(a.skills, ', '),
                    (SELECT string_agg(f.value, E'\\n' ORDER BY f.position)
                       FROM activity_fields f WHERE f.activity_id = a.id)) AS text`,
      [userId],
    );
    if (claimed.rows.length === 0) return;
    const { rows } = claimed;
    const ids = rows.map(({ id }) => id);
    try {
      const results = await classifyActivities(
        userId,
        rows[0].job,
        rows.map(({ text }) => text.slice(0, 3000)),
      );
      for (const [i, result] of results.entries()) {
        if (!result) continue;
        await getPool().query(
          `UPDATE activities SET traits = $2, category = COALESCE(category, $3), job_fit = $4,
                  job_fit_for = $5, traits_at = $6
            WHERE id = $1`,
          [rows[i].id, result.traits, result.category, result.fitsJob, rows[i].job, rows[i].updatedAt],
        );
      }
    } catch (error) {
      logError("특성 정하기 실패", error);
      return; // 나무 화면에서 다시 시도할 수 있다.
    } finally {
      await getPool()
        .query("UPDATE activities SET traits_run = NULL WHERE id = ANY($1)", [ids])
        .catch((error) => logError("특성 상태를 기록하지 못함", error));
    }
  }
}

export type TraitScore = { trait: Trait; points: number; activities: { id: string; title: string }[] };
export type TraitReport = {
  targetJob: string;
  scores: TraitScore[];
  // 점수가 가장 높은 특성. 아직 활동이 없으면 null이다.
  top: Trait | null;
  // 아직 특성을 정하지 못한 활동 수
  waiting: number;
  running: boolean;
};

export async function getTraits(userId: string): Promise<TraitReport> {
  const result = await getPool().query<{
    id: string;
    title: string;
    traits: string[];
    fits: boolean;
    job: string;
    outdated: boolean;
    running: boolean;
  }>(
    `SELECT a.id, a.title, a.traits, ${JOB} AS job, (${OUTDATED}) AS outdated,
            a.job_fit IS TRUE AND a.job_fit_for = ${JOB} AS fits,
            a.traits_run > now() - interval '3 minutes' AS running
       FROM activities a WHERE a.user_id = $1 AND a.withdrawn_at IS NULL ORDER BY a.id`,
    [userId],
  );
  const job = await getPool().query<{ job: string }>(
    "SELECT target_job AS job FROM profiles WHERE user_id = $1",
    [userId],
  );
  const targetJob = job.rows[0]?.job ?? "";
  const scores = TRAITS.map((trait): TraitScore => {
    const activities = result.rows
      .filter((row) =>
        trait === "직무 적합성" ? targetJob !== "" && row.fits : row.traits.includes(trait),
      )
      .map(({ id, title }) => ({ id, title }));
    return { trait, points: activities.length, activities };
  });
  const best = scores.reduce((a, b) => (b.points > a.points ? b : a));
  return {
    targetJob,
    scores,
    top: best.points > 0 ? best.trait : null,
    waiting: result.rows.filter((row) => row.outdated).length,
    running: result.rows.some((row) => row.running),
  };
}
