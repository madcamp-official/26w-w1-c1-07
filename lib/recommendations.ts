import "server-only";
import { logError } from "@/lib/log";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { recommendActivities } from "@/lib/ai/recommend-activities";
import { getPool } from "@/lib/db";
import type { Recommendation } from "@/lib/plan-rules";
import { getProfile } from "@/lib/profile";

const TIMED_OUT = "(status = 'running' AND started_at < now() - interval '10 minutes')";

export type RecommendationState = {
  prompt: string;
  status: "running" | "done" | "failed";
  results: Recommendation[];
};

export async function getRecommendations(userId: string): Promise<RecommendationState | null> {
  const result = await getPool().query<RecommendationState>(
    `SELECT prompt, results, CASE WHEN ${TIMED_OUT} THEN 'failed' ELSE status END AS status
       FROM recommendations WHERE user_id = $1`,
    [userId],
  );
  return result.rows[0] ?? null;
}

// 찾는 중이면 false를 돌려준다.
export async function startRecommendation(userId: string, prompt: string) {
  const runId = randomUUID();
  const result = await getPool().query(
    `INSERT INTO recommendations AS r (user_id, prompt, status, run_id) VALUES ($1, $2, 'running', $3)
     ON CONFLICT (user_id) DO UPDATE
       SET prompt = EXCLUDED.prompt, status = 'running', run_id = EXCLUDED.run_id, started_at = now()
     WHERE r.status <> 'running' OR r.started_at < now() - interval '10 minutes'`,
    [userId, prompt, runId],
  );
  if (result.rowCount === 0) return false;
  after(() => run(userId, prompt, runId));
  return true;
}

async function run(userId: string, prompt: string, runId: string) {
  let status = "done";
  let results: Recommendation[] | null = null;
  try {
    const { targetJob } = await getProfile(userId);
    results = await recommendActivities(userId, prompt, targetJob);
  } catch (error) {
    logError("활동 추천 실패", error);
    status = "failed";
  }
  await getPool()
    .query(
      `UPDATE recommendations SET status = $3, results = COALESCE($4, results)
        WHERE user_id = $1 AND run_id = $2`,
      [userId, runId, status, results && JSON.stringify(results)],
    )
    .catch((error) => logError("추천 결과를 저장하지 못함", error));
}
