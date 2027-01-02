import "server-only";
import { getPool } from "@/lib/db";
import type { Period } from "@/lib/time-rules";

export type Summary = {
  diaries: { id: string; content: string; createdAt: Date }[];
  activities: { id: string; title: string; skills: string[] }[];
};

// 기간 안에 쓴 일기와 활동. 활동은 그 활동을 쓴 일기의 시각을, 일기가 없으면 추가한 시각을 따른다.
export async function getSummary(userId: string, { from, to }: Period): Promise<Summary> {
  const [diaries, activities] = await Promise.all([
    getPool().query<Summary["diaries"][number]>(
      `SELECT id, content, created_at AS "createdAt" FROM diaries
        WHERE user_id = $1 AND created_at >= $2 AND created_at < $3 ORDER BY created_at, id`,
      [userId, from, to],
    ),
    getPool().query<Summary["activities"][number]>(
      `SELECT a.id, a.title, a.skills FROM activities a LEFT JOIN diaries d ON d.id = a.diary_id
        WHERE a.user_id = $1 AND a.withdrawn_at IS NULL
          AND COALESCE(d.created_at, a.created_at) >= $2 AND COALESCE(d.created_at, a.created_at) < $3
        ORDER BY COALESCE(d.created_at, a.created_at), a.id`,
      [userId, from, to],
    ),
  ]);
  return { diaries: diaries.rows, activities: activities.rows };
}
