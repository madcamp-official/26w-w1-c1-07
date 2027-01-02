import "server-only";
import type { PoolClient } from "pg";
import { getPool, withTransaction } from "@/lib/db";
import {
  MAX_FRIENDS,
  MAX_GOALS,
  MAX_GROUPS,
  MAX_MEMBERS,
  type CheerKind,
  type ForestTree,
  type Interests,
  difference,
  lineUp,
  similarity,
} from "@/lib/forest-rules";
import { calendarDay, getPeriod, recordDay } from "@/lib/time-rules";
import { getPublicTrees, getSettings } from "@/lib/tree";
import { witherOf } from "@/lib/tree-rules";

type Person = { id: string; nickname: string; alias: string | null };
const PERSON = `u.id, u.nickname,
  (SELECT alias FROM tree_aliases WHERE user_id = $1 AND target_id = u.id) AS alias`;
// $1이 $2의 나무를 볼 수 있는지: 내가 추가한 친구이거나 같은 그룹에 있다.
const CAN_SEE = `(EXISTS (SELECT 1 FROM friends WHERE user_id = $1 AND friend_id = $2)
  OR EXISTS (SELECT 1 FROM group_members a JOIN group_members b USING (group_id)
              WHERE a.user_id = $1 AND b.user_id = $2 AND a.user_id <> b.user_id))`;
// 그룹의 주인: 가장 먼저 들어온 사람
const OWNER = `(SELECT user_id FROM group_members WHERE group_id = g.id ORDER BY joined_at, user_id LIMIT 1)`;

async function toTrees(viewerId: string, people: Person[]): Promise<ForestTree[]> {
  const trees = await getPublicTrees([...new Set(people.map(({ id }) => id))], viewerId);
  return people.flatMap(({ id, nickname, alias }) => {
    const tree = trees.get(id);
    if (!tree) return [];
    const { length, stage, shape, restDays } = tree;
    return [{ id, nickname, alias, length, stage, shape, wither: witherOf(restDays) }];
  });
}

export type Group = { id: string; name: string; code: string | null; members: number };

// 내가 들어간 그룹. 코드는 그룹의 주인에게만 보인다.
export async function listGroups(userId: string): Promise<Group[]> {
  const result = await getPool().query<Group>(
    `SELECT g.id, g.name, CASE WHEN ${OWNER} = $1 THEN g.code END AS code,
            (SELECT count(*)::int FROM group_members WHERE group_id = g.id) AS members
       FROM groups g JOIN group_members m ON m.group_id = g.id AND m.user_id = $1
      ORDER BY m.joined_at`,
    [userId],
  );
  return result.rows;
}

export async function listFriends(userId: string): Promise<Person[]> {
  const result = await getPool().query<Person>(
    `SELECT ${PERSON} FROM friends f JOIN users u ON u.id = f.friend_id
      WHERE f.user_id = $1 ORDER BY f.created_at, u.id`,
    [userId],
  );
  return result.rows;
}

// 활동과 희망 직무에서 관심사를 센다. 이 값은 서버에서 비교할 때만 쓰고 브라우저에는 보내지 않는다.
// 모양을 비공개로 한 사람은 특성을 빼고 비교한다.
async function getInterests(userIds: string[]) {
  const result = await getPool().query<{ id: string; word: string; count: number }>(
    `SELECT id, word, count(*)::int AS count FROM (
       SELECT a.user_id AS id, 'kind:' || a.category AS word FROM activities a
        WHERE a.user_id = ANY($1) AND a.withdrawn_at IS NULL AND a.category IS NOT NULL
       UNION ALL
       SELECT a.user_id, 'skill:' || lower(skill) FROM activities a, unnest(a.skills) AS skill
        WHERE a.user_id = ANY($1) AND a.withdrawn_at IS NULL
       UNION ALL
       SELECT a.user_id, 'trait:' || trait FROM activities a
         JOIN users u ON u.id = a.user_id AND NOT u.shape_private, unnest(a.traits) AS trait
        WHERE a.user_id = ANY($1) AND a.withdrawn_at IS NULL
       UNION ALL
       SELECT p.user_id, 'job:' || lower(part) FROM profiles p,
              regexp_split_to_table(p.target_job, '\\s+') AS part
        WHERE p.user_id = ANY($1) AND part <> ''
     ) AS words GROUP BY id, word`,
    [userIds],
  );
  const interests = new Map<string, Interests>(userIds.map((id) => [id, new Map()]));
  for (const { id, word, count } of result.rows) interests.get(id)?.set(word, count);
  return interests;
}

// 내 나무, 친구 나무, 그룹의 숲
export async function getForest(userId: string) {
  const { treeCount, friendCode } = await getSettings(userId);
  const [friends, groups, members] = await Promise.all([
    listFriends(userId),
    listGroups(userId),
    getPool().query<Person & { groupId: string }>(
      `SELECT m.group_id AS "groupId", ${PERSON}
         FROM group_members m JOIN users u ON u.id = m.user_id
        WHERE m.group_id IN (SELECT group_id FROM group_members WHERE user_id = $1) AND u.id <> $1
        ORDER BY m.joined_at`,
      [userId],
    ),
  ]);
  const me = { id: userId, nickname: "내 나무", alias: null };
  const trees = new Map(
    (await toTrees(userId, [me, ...friends, ...members.rows])).map((tree) => [tree.id, tree]),
  );
  const pick = (people: Person[]) => people.flatMap(({ id }) => trees.get(id) ?? []);
  const mine = pick([me])[0];
  const interests = await getInterests([userId, ...friends.map(({ id }) => id)]);
  const alike = (a: { id: string }, b: { id: string }) =>
    similarity(interests.get(a.id) ?? new Map(), interests.get(b.id) ?? new Map());
  // 내 나무와 비슷한 순서로, 설정한 수만큼만 보여 준다. 나무의 크기와 모양도 조금 반영한다.
  const shown = pick(friends)
    .map((tree) => ({ ...tree, near: alike(mine, tree) * 0.75 + (1 - difference(mine, tree)) * 0.25 }))
    .sort((a, b) => b.near - a.near)
    .slice(0, treeCount);
  return {
    me: mine,
    friendCode,
    friendCount: friends.length,
    friends: lineUp(shown, alike),
    groups: groups.map(({ id, name, members: count }) => ({
      id,
      name,
      count,
      trees: pick(members.rows.filter(({ groupId }) => groupId === id)),
    })),
  };
}

// 볼 수 있는 나무 하나. 볼 수 없으면 없는 나무와 똑같이 null을 돌려준다.
export async function getOtherTree(userId: string, targetId: string) {
  const found = await getPool().query<Person & { isFriend: boolean; sent: CheerKind[] }>(
    `SELECT ${PERSON},
            EXISTS (SELECT 1 FROM friends WHERE user_id = $1 AND friend_id = $2) AS "isFriend",
            ARRAY(SELECT kind FROM cheers
                   WHERE from_id = $1 AND to_id = $2 AND day = $3) AS sent
       FROM users u WHERE u.id = $2 AND ${CAN_SEE}`,
    [userId, targetId, calendarDay(new Date())],
  );
  const person = found.rows[0];
  if (!person) return null;
  const [tree] = await toTrees(userId, [person]);
  return tree ? { tree, isFriend: person.isFriend, sent: person.sent } : null;
}

export type GroupGoal = { id: string; title: string; date: string | null };

export async function getGroup(userId: string, groupId: string) {
  const group = (await listGroups(userId)).find(({ id }) => id === groupId);
  if (!group) return null;
  // 기록의 내용은 읽지 않고, 오늘 쓴 일기가 있는지만 확인한다.
  const { from, to } = getPeriod("day", recordDay(new Date()));
  const [members, goals] = await Promise.all([
    getPool().query<Person & { wroteToday: boolean }>(
      `SELECT ${PERSON},
              EXISTS (SELECT 1 FROM diaries WHERE user_id = u.id
                         AND created_at >= $3 AND created_at < $4) AS "wroteToday"
         FROM group_members m JOIN users u ON u.id = m.user_id
        WHERE m.group_id = $2 ORDER BY m.joined_at`,
      [userId, groupId, from, to],
    ),
    getPool().query<GroupGoal>(
      `SELECT id, title, target_date::text AS date FROM group_goals WHERE group_id = $1 ORDER BY id`,
      [groupId],
    ),
  ]);
  const trees = await toTrees(userId, members.rows);
  return {
    ...group,
    goals: goals.rows,
    trees: trees.map((tree) => ({
      ...tree,
      wroteToday: members.rows.find(({ id }) => id === tree.id)?.wroteToday ?? false,
    })),
  };
}

const lockUser = (client: PoolClient, userId: string) =>
  client.query("SELECT 1 FROM users WHERE id = $1 FOR UPDATE", [userId]);
const count = async (client: PoolClient, sql: string, value: string) =>
  (await client.query<{ count: number }>(`SELECT count(*)::int AS count FROM ${sql}`, [value])).rows[0]
    .count;

export type JoinResult = "ok" | "not_found" | "self" | "already" | "full";

export function addFriend(userId: string, code: string): Promise<JoinResult> {
  return withTransaction(async (client) => {
    await lockUser(client, userId);
    const found = await client.query<{ id: string }>("SELECT id FROM users WHERE friend_code = $1", [
      code,
    ]);
    const friend = found.rows[0];
    if (!friend) return "not_found";
    if (friend.id === userId) return "self";
    if ((await count(client, "friends WHERE user_id = $1", userId)) >= MAX_FRIENDS) return "full";
    const added = await client.query(
      "INSERT INTO friends (user_id, friend_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [userId, friend.id],
    );
    return added.rowCount === 1 ? "ok" : "already";
  });
}

export async function removeFriend(userId: string, friendId: string) {
  const result = await getPool().query("DELETE FROM friends WHERE user_id = $1 AND friend_id = $2", [
    userId,
    friendId,
  ]);
  return result.rowCount === 1;
}

export function createGroup(userId: string, name: string) {
  return withTransaction(async (client) => {
    await lockUser(client, userId);
    if ((await count(client, "group_members WHERE user_id = $1", userId)) >= MAX_GROUPS) return false;
    const group = await client.query<{ id: string }>(
      "INSERT INTO groups (name) VALUES ($1) RETURNING id",
      [name],
    );
    await client.query("INSERT INTO group_members (group_id, user_id) VALUES ($1, $2)", [
      group.rows[0].id,
      userId,
    ]);
    return true;
  });
}

export function joinGroup(userId: string, code: string): Promise<JoinResult> {
  return withTransaction(async (client) => {
    await lockUser(client, userId);
    const found = await client.query<{ id: string }>(
      "SELECT id FROM groups WHERE code = $1 FOR UPDATE",
      [code],
    );
    const group = found.rows[0];
    if (!group) return "not_found";
    const joined = await client.query(
      "SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2",
      [group.id, userId],
    );
    if (joined.rowCount) return "already";
    if (
      (await count(client, "group_members WHERE group_id = $1", group.id)) >= MAX_MEMBERS ||
      (await count(client, "group_members WHERE user_id = $1", userId)) >= MAX_GROUPS
    ) {
      return "full";
    }
    await client.query("INSERT INTO group_members (group_id, user_id) VALUES ($1, $2)", [
      group.id,
      userId,
    ]);
    return "ok";
  });
}

export function leaveGroup(userId: string, groupId: string) {
  return withTransaction(async (client) => {
    // 마지막 두 사람이 동시에 나가도 빈 그룹이 남지 않게 한다.
    await client.query("SELECT 1 FROM groups WHERE id = $1 FOR UPDATE", [groupId]);
    const result = await client.query(
      "DELETE FROM group_members WHERE group_id = $1 AND user_id = $2",
      [groupId, userId],
    );
    return result.rowCount === 1;
  });
}

export async function setAlias(userId: string, targetId: string, alias: string) {
  const visible = await getPool().query(`SELECT 1 WHERE ${CAN_SEE}`, [userId, targetId]);
  if (visible.rowCount === 0) return false;
  await (alias
    ? getPool().query(
        `INSERT INTO tree_aliases (user_id, target_id, alias) VALUES ($1, $2, $3)
         ON CONFLICT (user_id, target_id) DO UPDATE SET alias = EXCLUDED.alias`,
        [userId, targetId, alias],
      )
    : getPool().query("DELETE FROM tree_aliases WHERE user_id = $1 AND target_id = $2", [
        userId,
        targetId,
      ]));
  return true;
}

export async function sendCheer(userId: string, targetId: string, kind: CheerKind) {
  const visible = await getPool().query(`SELECT 1 WHERE ${CAN_SEE}`, [userId, targetId]);
  if (visible.rowCount === 0) return "not_found" as const;
  const sent = await getPool().query(
    `INSERT INTO cheers (from_id, to_id, kind, day) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
    [userId, targetId, kind, calendarDay(new Date())],
  );
  return sent.rowCount === 1 ? ("ok" as const) : ("already" as const);
}

// 최근 7일 동안 받은 응원
export async function listCheers(userId: string) {
  const result = await getPool().query<
    Pick<Person, "nickname" | "alias"> & { kind: CheerKind; day: string }
  >(
    `SELECT ${PERSON}, c.kind, c.day::text AS day FROM cheers c JOIN users u ON u.id = c.from_id
      WHERE c.to_id = $1 AND c.created_at > now() - interval '7 days'
      ORDER BY c.created_at DESC LIMIT 20`,
    [userId],
  );
  return result.rows;
}

const IS_MEMBER = "EXISTS (SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2)";

export async function addGroupGoal(
  userId: string,
  groupId: string,
  title: string,
  date: string | null,
) {
  return withTransaction(async (client) => {
    await client.query("SELECT 1 FROM groups WHERE id = $1 FOR UPDATE", [groupId]);
    const member = await client.query(`SELECT 1 WHERE ${IS_MEMBER}`, [groupId, userId]);
    if (member.rowCount === 0) return "not_found" as const;
    if ((await count(client, "group_goals WHERE group_id = $1", groupId)) >= MAX_GOALS) {
      return "full" as const;
    }
    await client.query("INSERT INTO group_goals (group_id, title, target_date) VALUES ($1, $2, $3)", [
      groupId,
      title,
      date,
    ]);
    return "ok" as const;
  });
}

export async function deleteGroupGoal(userId: string, goalId: string) {
  const result = await getPool().query(
    `DELETE FROM group_goals g USING group_members m
      WHERE g.id = $1 AND m.group_id = g.group_id AND m.user_id = $2`,
    [goalId, userId],
  );
  return result.rowCount === 1;
}
