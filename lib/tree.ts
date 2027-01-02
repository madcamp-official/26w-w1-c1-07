import "server-only";
import { getPool } from "@/lib/db";
import { recordDay } from "@/lib/time-rules";
import { getTraits } from "@/lib/traits";
import type { TreeLook } from "@/lib/three/tree";
import { SHAPE_STAGE, growTree, witherOf, type DecorationId, type Growth, type Trait } from "@/lib/tree-rules";

// 테스트할 때만 켠다. 일기를 쓴 날이 아니라 일기의 수로 빨리 자란다.
const isTest = () => process.env.TREE_TEST_MODE === "1";

// 화면에 그릴 나무. shape가 null이면 단계별 기본 모양이다.
export type Tree = Growth & { shape: Trait | null };

// 3D로 그리는 데 필요한 것만 고른다.
export const toLook = (id: string, tree: Tree, decorations: DecorationId[] = []): TreeLook => ({
  id,
  length: tree.length,
  stage: tree.stage,
  shape: tree.shape,
  wither: witherOf(tree.restDays),
  decorations,
});

export async function getTree(userId: string): Promise<Tree> {
  const [days, { top }] = await Promise.all([
    getPool().query<{ days: string[]; diaries: number }>(
      // 일기를 지워도 길이가 그대로이도록, 일기가 아니라 따로 남긴 날짜를 읽는다.
      `SELECT ARRAY(SELECT day::text FROM record_days WHERE user_id = $1) AS days,
              (SELECT count(*)::int FROM diaries WHERE user_id = $1) AS diaries`,
      [userId],
    ),
    getTraits(userId),
  ]);
  const [row] = days.rows;
  const growth = growTree(row.days, recordDay(new Date()), isTest() ? row.diaries : null);
  return { ...growth, shape: growth.stage >= SHAPE_STAGE ? top : null };
}

// 여러 사람의 나무를 한꺼번에 계산한다. 모양을 비공개로 한 사람은 남에게 기본 모양으로 보인다.
export async function getPublicTrees(
  userIds: string[],
  viewerId: string,
): Promise<Map<string, Tree>> {
  const result = await getPool().query<{ id: string; private: boolean; days: string[]; diaries: number }>(
    `SELECT u.id, u.shape_private AS private,
            ARRAY(SELECT day::text FROM record_days WHERE user_id = u.id) AS days,
            (SELECT count(*)::int FROM diaries WHERE user_id = u.id) AS diaries
       FROM users u WHERE u.id = ANY($1)`,
    [userIds],
  );
  const today = recordDay(new Date());
  const trees = await Promise.all(
    result.rows.map(async (row) => {
      const growth = growTree(row.days, today, isTest() ? row.diaries : null);
      const shape =
        (row.private && row.id !== viewerId) || growth.stage < SHAPE_STAGE ? null : (await getTraits(row.id)).top;
      return [row.id, { ...growth, shape }] as const;
    }),
  );
  return new Map(trees);
}

export type Settings = {
  friendCode: string;
  shapePrivate: boolean;
  treeCount: number;
  decorations: DecorationId[];
};

export async function getSettings(userId: string): Promise<Settings> {
  const result = await getPool().query<Settings>(
    `SELECT friend_code AS "friendCode", shape_private AS "shapePrivate",
            tree_count AS "treeCount", decorations FROM users WHERE id = $1`,
    [userId],
  );
  return result.rows[0];
}

// 보낸 설정만 바꾼다.
export async function saveSettings(userId: string, settings: Partial<Omit<Settings, "friendCode">>) {
  await getPool().query(
    `UPDATE users SET shape_private = COALESCE($2, shape_private),
            tree_count = COALESCE($3, tree_count), decorations = COALESCE($4, decorations)
      WHERE id = $1`,
    [
      userId,
      settings.shapePrivate ?? null,
      settings.treeCount ?? null,
      settings.decorations ?? null,
    ],
  );
}

export async function getActivityCount(userId: string) {
  const result = await getPool().query<{ count: number }>(
    "SELECT count(*)::int AS count FROM activities WHERE user_id = $1 AND withdrawn_at IS NULL",
    [userId],
  );
  return result.rows[0].count;
}
