import "server-only";
import { logError } from "@/lib/log";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import type { PoolClient } from "pg";
import { findSimilar, type ActivityProposal, type Proposal } from "@/lib/activity-rules";
import { getPool, withTransaction } from "@/lib/db";
import { analyzeDiary, type Analysis } from "@/lib/ai/analyze-diary";

export type AnalysisState = {
  status: "running" | "done" | "failed" | "stale";
  proposals: Exclude<Proposal, { kind: "profile" }>[];
  collectedCount: number;
};

// 서버가 꺼져 끝나지 못한 분석은 3분 뒤 실패로 본다.
const TIMED_OUT = "(analyses.status = 'running' AND analyses.started_at < now() - interval '3 minutes')";

export async function listAnalyses(diaryIds: string[]): Promise<Map<string, AnalysisState>> {
  const result = await getPool().query<AnalysisState & { diaryId: string }>(
    `SELECT diary_id AS "diaryId",
            CASE WHEN ${TIMED_OUT} THEN 'failed' ELSE status END AS status,
            COALESCE((SELECT jsonb_agg(jsonb_build_object(
                               'id', p.id::text, 'kind', p.kind, 'data', p.data) ORDER BY p.id)
                        FROM proposals p
                       WHERE p.diary_id = analyses.diary_id AND p.status = 'pending'), '[]')
              AS proposals,
            (SELECT count(*)::int FROM proposals p
              WHERE p.diary_id = analyses.diary_id AND p.status = 'collected')
              AS "collectedCount"
       FROM analyses
      WHERE diary_id = ANY($1::bigint[])`,
    [diaryIds],
  );
  return new Map(result.rows.map(({ diaryId, ...state }) => [diaryId, state]));
}

// 분석을 시작한다. 이미 분석 중이거나 끝난 일기, 내 것이 아닌 일기는 시작하지 않고 false를 돌려준다.
export async function startAnalysis(userId: string, diaryId: string): Promise<boolean> {
  const runId = randomUUID();
  // 확인과 변경을 SQL 하나로 처리해, 버튼을 두 번 눌러도 한 번만 실행된다.
  const result = await getPool().query(
    `INSERT INTO analyses (diary_id, status, run_id)
     SELECT id, 'running', $3 FROM diaries WHERE id = $1 AND user_id = $2
     ON CONFLICT (diary_id) DO UPDATE
        SET status = 'running', run_id = $3, started_at = now()
      WHERE analyses.status IN ('failed', 'stale') OR ${TIMED_OUT}`,
    [diaryId, userId, runId],
  );
  if (result.rowCount === 0) return false;
  after(() => runAnalysis(diaryId, runId)); // 응답을 보낸 뒤에 실행한다.
  return true;
}

type Collected = { kind: "activity" | "story"; id: string; text: string };

async function runAnalysis(diaryId: string, runId: string) {
  try {
    const diary = await getPool().query<{
      userId: string;
      content: string;
      writtenOn: string;
      before: string | null;
    }>(
      `SELECT d.user_id AS "userId", d.content, a.content AS before,
              to_char(d.created_at AT TIME ZONE 'Asia/Seoul', 'YYYY-MM-DD') AS "writtenOn"
         FROM diaries d JOIN analyses a ON a.diary_id = d.id
        WHERE d.id = $1 AND a.run_id = $2`,
      [diaryId, runId],
    );
    const record = diary.rows[0];
    if (!record) return; // 그사이 일기를 고치거나 지웠다.

    // 고치기 전 일기에서 수집한 것이 있으면, 사실이 달라졌는지 함께 물어본다.
    const collected =
      record.before !== null && record.before !== record.content
        ? await getPool().query<Collected>(
            `SELECT 'activity' AS kind, id, '활동: ' || title AS text FROM activities
              WHERE diary_id = $1 AND withdrawn_at IS NULL
             UNION ALL
             SELECT 'story', id, type || ': ' || value FROM stories
              WHERE diary_id = $1 AND source = 'diary'`,
            [diaryId],
          )
        : { rows: [] };
    const before =
      record.before !== null && collected.rows.length > 0
        ? { content: record.before, collected: collected.rows.map(({ text }) => text) }
        : null;
    const analysis = await analyzeDiary(record.userId, { ...record, before });
    await saveAnalysis(diaryId, runId, analysis, collected.rows);
  } catch (error) {
    logError("일기 분석 실패", error);
    await getPool()
      .query("UPDATE analyses SET status = 'failed' WHERE diary_id = $1 AND run_id = $2", [
        diaryId,
        runId,
      ])
      .catch((dbError) => logError("분석 실패를 기록하지 못함", dbError));
  }
}

type Handled = {
  kind: string;
  data: { title?: string; quote?: string | null; fields?: { quote: string | null }[] };
};

async function saveAnalysis(
  diaryId: string,
  runId: string,
  analysis: Analysis,
  collected: Collected[],
) {
  await withTransaction(async (client) => {
    const current = await client.query(
      `SELECT 1 FROM analyses
        WHERE diary_id = $1 AND run_id = $2 AND status = 'running' FOR UPDATE`,
      [diaryId, runId],
    );
    if (!current.rows[0]) return; // 더 새로운 분석이 시작됐거나 일기가 바뀌었다.
    await client.query("DELETE FROM proposals WHERE diary_id = $1 AND status = 'pending'", [diaryId]);

    // 1. 사실이 달라진 것은 목록에서 빼고 다시 수집하게 한다.
    for (const i of analysis.changed) {
      const { kind, id } = collected[i];
      await client.query(`DELETE FROM proposals WHERE diary_id = $1 AND ${kind}_id = $2`, [diaryId, id]);
      await client.query(
        kind === "activity"
          ? "UPDATE activities SET withdrawn_at = now(), updated_at = now() WHERE id = $1"
          : "DELETE FROM stories WHERE id = $1",
        [id],
      );
    }

    // 2. 이미 수집했거나 넘긴 것과 같은 근거를 쓰는 제안은 다시 보여 주지 않는다.
    const handled = await client.query<Handled>(
      "SELECT kind, data FROM proposals WHERE diary_id = $1",
      [diaryId],
    );
    const quotesOf = (item: Handled) =>
      [item.data.quote, ...(item.data.fields ?? []).map((field) => field.quote)].filter(Boolean);
    const isNew = (item: Handled) =>
      !handled.rows.some(
        (old) =>
          old.kind === item.kind &&
          ((old.data.title !== undefined && old.data.title === item.data.title) ||
            quotesOf(old).some((quote) => quotesOf(item).includes(quote))),
      );
    const activities = analysis.activities
      .map((data) => {
        const index = data.replaces ? Number(data.replaces) : -1;
        const old = analysis.changed.includes(index) ? collected[index] : undefined;
        return { ...data, replaces: old?.kind === "activity" ? old.id : null };
      })
      .filter((data) => data.replaces !== null || isNew({ kind: "activity", data }));
    await matchWithdrawn(client, diaryId, activities);

    const proposals = [
      ...activities.map((data) => ({ kind: "activity", data: data as object })),
      ...analysis.stories
        .filter((data) => isNew({ kind: "story", data }))
        .map((data) => ({ kind: "story", data: data as object })),
    ];
    for (const { kind, data } of proposals) {
      await client.query("INSERT INTO proposals (diary_id, kind, data) VALUES ($1, $2, $3)", [
        diaryId,
        kind,
        JSON.stringify(data),
      ]);
    }
    // 비교를 마쳤으므로 고치기 전 일기의 사본을 지운다.
    await client.query("UPDATE analyses SET status = 'done', content = NULL WHERE diary_id = $1", [
      diaryId,
    ]);
  });
}

// 다시 수집하기를 기다리는 활동마다 그것을 바꿀 제안을 하나씩 이어 준다.
// 일기에서 사라져 이어 줄 제안이 없는 활동은 지운다.
async function matchWithdrawn(client: PoolClient, diaryId: string, activities: ActivityProposal[]) {
  const withdrawn = await client.query<{ id: string; title: string }>(
    "SELECT id, title FROM activities WHERE diary_id = $1 AND withdrawn_at IS NOT NULL",
    [diaryId],
  );
  for (const old of withdrawn.rows) {
    if (activities.some(({ replaces }) => replaces === old.id)) continue;
    const free = activities.filter(({ replaces }) => !replaces);
    const match = free.find((item) => findSimilar([old, item]).length > 0);
    if (match) match.replaces = old.id;
    else await client.query("DELETE FROM activities WHERE id = $1", [old.id]);
  }
}
