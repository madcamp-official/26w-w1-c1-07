import "server-only";
import { getPool, withTransaction } from "@/lib/db";
import { recordDay } from "@/lib/time-rules";

export type Diary = {
  // bigint는 JavaScript 숫자보다 클 수 있어서 pg가 문자열로 돌려준다.
  id: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};

// SQL의 created_at을 JavaScript에서 쓰는 이름 createdAt으로 바꿔 읽는다.
const COLUMNS = `id, content, created_at AS "createdAt", updated_at AS "updatedAt"`;

export async function listDiaries(userId: string): Promise<Diary[]> {
  const result = await getPool().query<Diary>(
    `SELECT ${COLUMNS}
       FROM diaries
      WHERE user_id = $1
      ORDER BY created_at DESC, id DESC
      LIMIT 50`,
    [userId],
  );
  return result.rows;
}

// from부터 to 전까지 쓴 일기를 오래된 것부터 읽는다.
export async function listDiariesIn(userId: string, from: Date, to: Date): Promise<Diary[]> {
  const result = await getPool().query<Diary>(
    `SELECT ${COLUMNS} FROM diaries
      WHERE user_id = $1 AND created_at >= $2 AND created_at < $3
      ORDER BY created_at, id LIMIT 500`,
    [userId, from, to],
  );
  return result.rows;
}

export async function getDiary(userId: string, diaryId: string): Promise<Diary | null> {
  const result = await getPool().query<Diary>(
    `SELECT ${COLUMNS} FROM diaries WHERE id = $1 AND user_id = $2`,
    [diaryId, userId],
  );
  return result.rows[0] ?? null;
}

// 책장에 꽂을 달과 그달의 일기 수. 최근 달부터 돌려준다.
export async function listMonths(userId: string): Promise<{ month: string; count: number }[]> {
  const result = await getPool().query<{ month: string; count: number }>(
    `SELECT to_char(created_at AT TIME ZONE 'Asia/Seoul', 'YYYY-MM') AS month, count(*)::int AS count
       FROM diaries WHERE user_id = $1 GROUP BY 1 ORDER BY 1 DESC`,
    [userId],
  );
  return result.rows;
}

// 수집 바구니에 보일 일기: 수집하지 않은 제안이 있거나 분석하지 못한 것
export async function listWaitingDiaries(userId: string): Promise<Diary[]> {
  const result = await getPool().query<Diary>(
    `SELECT ${COLUMNS} FROM diaries
      WHERE user_id = $1 AND (
              EXISTS (SELECT 1 FROM proposals p WHERE p.diary_id = diaries.id AND p.status = 'pending')
           OR NOT EXISTS (SELECT 1 FROM analyses a WHERE a.diary_id = diaries.id AND a.status = 'done'))
      ORDER BY created_at DESC, id DESC LIMIT 50`,
    [userId],
  );
  return result.rows;
}

export async function createDiary(userId: string, content: string): Promise<Diary> {
  // $1, $2 자리에 들어갈 값은 SQL 문장과 따로 보낸다. 값은 명령으로 실행되지 않는다.
  return withTransaction(async (client) => {
    const result = await client.query<Diary>(
      `INSERT INTO diaries (user_id, content)
       VALUES ($1, $2)
       RETURNING ${COLUMNS}`,
      [userId, content],
    );
    // 나무는 이 날짜로 자란다. 나중에 일기를 지워도 날짜는 남는다.
    await client.query(
      "INSERT INTO record_days (user_id, day) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [userId, recordDay(result.rows[0].createdAt)],
    );
    return result.rows[0];
  });
}

// 고친 일기를 돌려준다. 내 일기가 아니거나 없으면 null을 돌려준다.
export async function updateDiary(
  userId: string,
  diaryId: string,
  content: string,
): Promise<Diary | null> {
  return withTransaction(async (client) => {
    // 사실이 달라졌는지 비교하려고, 수집한 것이 있을 때만 고치기 전 내용을 잠시 남긴다.
    // 다시 분석하기 전에 또 고치면 마지막으로 분석한 내용을 그대로 둔다.
    await client.query(
      `UPDATE analyses a SET content = COALESCE(a.content, d.content) FROM diaries d
        WHERE d.id = $1 AND d.user_id = $2 AND a.diary_id = d.id AND d.content <> $3
          AND (EXISTS (SELECT 1 FROM activities v WHERE v.diary_id = d.id)
               OR EXISTS (SELECT 1 FROM stories s WHERE s.diary_id = d.id))`,
      [diaryId, userId, content],
    );
    const result = await client.query<Diary>(
      `UPDATE diaries
          SET content = $3, updated_at = now()
        WHERE id = $1 AND user_id = $2
        RETURNING ${COLUMNS}`,
      [diaryId, userId, content],
    );
    if (!result.rows[0]) return null;

    // 예전 내용으로 만든 제안은 맞지 않으므로 지운다.
    // 이미 수집한 활동은 다시 분석해 사실이 달라졌을 때만 뺀다(analysis.ts).
    await client.query(
      `UPDATE analyses
          SET status = 'stale', run_id = gen_random_uuid()
        WHERE diary_id = $1`,
      [diaryId],
    );
    await client.query("DELETE FROM proposals WHERE diary_id = $1 AND status = 'pending'", [
      diaryId,
    ]);
    return result.rows[0];
  });
}

// 지웠으면 true, 내 일기가 아니거나 없으면 false를 돌려준다.
export async function deleteDiary(userId: string, diaryId: string): Promise<boolean> {
  const result = await getPool().query(
    "DELETE FROM diaries WHERE id = $1 AND user_id = $2",
    [diaryId, userId],
  );
  return result.rowCount === 1;
}
