import "server-only";
import { getPool } from "@/lib/db";
import type { FileFormat } from "@/lib/files/formats";
import type { ReceivedFile } from "@/lib/files/open-file";

export const MAX_ATTACHMENTS = 5;
export type Attachment = { id: string; name: string; format: FileFormat };

export async function listAttachments(diaryIds: string[]): Promise<Map<string, Attachment[]>> {
  const result = await getPool().query<Attachment & { diaryId: string }>(
    `SELECT id, diary_id AS "diaryId", name, format FROM diary_attachments
      WHERE diary_id = ANY($1) ORDER BY id`,
    [diaryIds],
  );
  const found = new Map<string, Attachment[]>();
  for (const { diaryId, ...file } of result.rows) {
    found.set(diaryId, [...(found.get(diaryId) ?? []), file]);
  }
  return found;
}

// 내 일기이고 아직 자리가 있을 때만 저장한다. 일기 줄을 잠가 동시에 올려도 개수를 지킨다.
export async function addAttachment(userId: string, diaryId: string, file: ReceivedFile) {
  const result = await getPool().query(
    `WITH diary AS (SELECT id FROM diaries WHERE id = $1 AND user_id = $2 FOR UPDATE)
     INSERT INTO diary_attachments (diary_id, name, format, data)
     SELECT id, $3, $4, $5 FROM diary
      WHERE (SELECT count(*) FROM diary_attachments WHERE diary_id = $1) < $6`,
    [diaryId, userId, file.name, file.format, file.data, MAX_ATTACHMENTS],
  );
  return result.rowCount === 1;
}

export async function getAttachment(userId: string, id: string): Promise<ReceivedFile | null> {
  const result = await getPool().query<ReceivedFile>(
    `SELECT f.name, f.format, f.data FROM diary_attachments f JOIN diaries d ON d.id = f.diary_id
      WHERE f.id = $1 AND d.user_id = $2`,
    [id, userId],
  );
  return result.rows[0] ?? null;
}

export async function deleteAttachment(userId: string, id: string) {
  const result = await getPool().query(
    `DELETE FROM diary_attachments f USING diaries d
      WHERE f.id = $1 AND d.id = f.diary_id AND d.user_id = $2`,
    [id, userId],
  );
  return result.rowCount === 1;
}
