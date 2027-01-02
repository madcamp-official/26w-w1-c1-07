import "server-only";
import { logError } from "@/lib/log";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import type { Proposal } from "@/lib/activity-rules";
import { analyzeFile } from "@/lib/ai/analyze-file";
import { getPool, withTransaction } from "@/lib/db";
import { isImage, type FileFormat } from "@/lib/files/formats";
import { FileError, type ReceivedFile } from "@/lib/files/open-file";
import { readText } from "@/lib/files/read-text";

const TIMED_OUT = "(status = 'running' AND started_at < now() - interval '5 minutes')";

export type Upload = {
  id: string;
  name: string;
  format: FileFormat;
  status: "running" | "done" | "failed";
  message: string | null;
  // 원본이 남아 있어 다시 읽을 수 있는지
  canRetry: boolean;
  // 사진과 PDF는 원문과 자동으로 비교하지 못한다.
  unchecked: boolean;
  proposals: Proposal[];
  collectedCount: number;
};

// waiting이 true이면 아직 볼 것이 남은 파일만 읽는다.
export async function listUploads(userId: string, waiting = false): Promise<Upload[]> {
  const result = await getPool().query<Omit<Upload, "unchecked">>(
    `SELECT * FROM (
       SELECT u.id, u.name, u.format, u.message, u.data IS NOT NULL AS "canRetry", u.created_at,
              CASE WHEN ${TIMED_OUT} THEN 'failed' ELSE u.status END AS status,
              COALESCE((SELECT jsonb_agg(jsonb_build_object(
                                 'id', p.id::text, 'kind', p.kind, 'data', p.data)
                                 ORDER BY p.kind = 'profile' DESC, p.id)
                          FROM proposals p WHERE p.upload_id = u.id AND p.status = 'pending'), '[]')
                AS proposals,
              (SELECT count(*)::int FROM proposals p
                WHERE p.upload_id = u.id AND p.status = 'collected') AS "collectedCount"
         FROM uploads u WHERE u.user_id = $1) found
      WHERE NOT $2 OR status <> 'done' OR jsonb_array_length(proposals) > 0
      ORDER BY created_at DESC, id DESC LIMIT 50`,
    [userId, waiting],
  );
  return result.rows.map((row) => ({
    ...row,
    unchecked: row.format === "pdf" || isImage(row.format),
  }));
}

export async function createUpload(userId: string, file: ReceivedFile): Promise<"ok" | "busy"> {
  const runId = randomUUID();
  const id = await withTransaction(async (client) => {
    await client.query("SELECT 1 FROM users WHERE id = $1 FOR UPDATE", [userId]);
    const running = await client.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM uploads
        WHERE user_id = $1 AND status = 'running' AND NOT ${TIMED_OUT}`,
      [userId],
    );
    if (running.rows[0].count >= 5) return null;
    // 읽지 못한 파일의 원본도 하루가 지나면 지운다.
    await client.query(
      "UPDATE uploads SET data = NULL WHERE user_id = $1 AND created_at < now() - interval '1 day'",
      [userId],
    );
    const saved = await client.query<{ id: string }>(
      `INSERT INTO uploads (user_id, name, format, data, status, run_id)
       VALUES ($1, $2, $3, $4, 'running', $5) RETURNING id`,
      [userId, file.name, file.format, file.data, runId],
    );
    return saved.rows[0].id;
  });
  if (!id) return "busy";
  after(() => runUpload(id, runId));
  return "ok";
}

export async function retryUpload(userId: string, id: string) {
  const runId = randomUUID();
  const result = await getPool().query(
    `UPDATE uploads SET status = 'running', run_id = $3, started_at = now(), message = NULL
      WHERE id = $1 AND user_id = $2 AND data IS NOT NULL AND (status = 'failed' OR ${TIMED_OUT})`,
    [id, userId, runId],
  );
  if (result.rowCount === 0) return false;
  after(() => runUpload(id, runId));
  return true;
}

export async function deleteUpload(userId: string, id: string) {
  const result = await getPool().query("DELETE FROM uploads WHERE id = $1 AND user_id = $2", [
    id,
    userId,
  ]);
  return result.rowCount === 1;
}

async function runUpload(id: string, runId: string) {
  try {
    const found = await getPool().query<ReceivedFile & { userId: string }>(
      `SELECT user_id AS "userId", name, format, data FROM uploads
        WHERE id = $1 AND run_id = $2 AND data IS NOT NULL`,
      [id, runId],
    );
    const file = found.rows[0];
    if (!file) return;
    const { activities, profile } = await analyzeFile(
      file.userId,
      file,
      readText(file.format, file.data),
    );
    await withTransaction(async (client) => {
      // 결과를 저장하면서 원본을 지운다.
      const current = await client.query(
        "UPDATE uploads SET status = 'done', data = NULL, message = NULL WHERE id = $1 AND run_id = $2",
        [id, runId],
      );
      if (current.rowCount === 0) return;
      const proposals = [
        ...(profile ? [{ kind: "profile", data: profile as object }] : []),
        ...activities.map((data) => ({ kind: "activity", data: data as object })),
      ];
      for (const { kind, data } of proposals) {
        await client.query("INSERT INTO proposals (upload_id, kind, data) VALUES ($1, $2, $3)", [
          id,
          kind,
          JSON.stringify(data),
        ]);
      }
    });
  } catch (error) {
    logError("파일 읽기 실패", error);
    const message = error instanceof FileError ? error.message : null;
    await getPool()
      .query(
        // 형식이 잘못된 파일은 다시 읽어도 같으므로 원본을 바로 지운다.
        `UPDATE uploads SET status = 'failed', message = $3,
                data = CASE WHEN $3::text IS NULL THEN data END
          WHERE id = $1 AND run_id = $2`,
        [id, runId, message],
      )
      .catch((dbError) => logError("파일 실패를 기록하지 못함", dbError));
  }
}
