import "server-only";
import type { PoolClient } from "pg";
import { z } from "zod";
import { getPool, withTransaction } from "@/lib/db";
import { isId } from "@/lib/http";
import { ProfileInput, mergeProfile } from "@/lib/profile";
import { proposalMarks } from "@/lib/proposal-marks";
import {
  CATEGORIES,
  FIELD_NAMES,
  MAX_FIELD_LENGTH,
  isPeriod,
  type Category,
  type FieldName,
  type Proposal,
  type Source,
} from "@/lib/activity-rules";

const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((value) => !value.includes("\0"));
const period = z
  .string()
  .refine(isPeriod, "날짜는 2026, 2026-03, 2026-03-02처럼 써 주세요.")
  .nullable();

const shape = {
  title: text(200),
  periodStart: period,
  periodEnd: period,
  ongoing: z.boolean(),
  skills: z.array(text(50)).max(30),
};
const field = { field: z.enum(FIELD_NAMES), value: text(MAX_FIELD_LENGTH) };

function inOrder({ periodStart, periodEnd }: { periodStart: string | null; periodEnd: string | null }) {
  return (
    !periodStart ||
    !periodEnd ||
    // 연도만 아는 경우처럼 길이가 다르면 짧은 쪽에 맞춰 비교한다.
    periodStart.slice(0, periodEnd.length) <= periodEnd.slice(0, periodStart.length)
  );
}
const ORDER_MESSAGE = "끝난 날짜가 시작한 날짜보다 빠릅니다.";

// 일기의 제안을 확인하는 화면에서 보내는 내용의 형식
export const CollectActivity = z
  .object({ ...shape, fields: z.array(z.object(field)).max(40) })
  .refine(inOrder, ORDER_MESSAGE);

// 활동 화면에서 보내는 내용의 형식. 이미 있는 칸은 id로 가리키고, 새 칸의 id는 null이다.
const fieldId = z.string().refine(isId);
export const EditActivity = z
  .object({
    ...shape,
    // null이면 AI가 종류를 정한다.
    category: z.enum(CATEGORIES).nullable(),
    fields: z.array(z.object({ ...field, id: fieldId.nullable() })).max(60),
    removedFieldIds: z.array(fieldId).max(60),
  })
  .refine(inOrder, ORDER_MESSAGE);
export const CollectStory = z.object({ value: text(MAX_FIELD_LENGTH) });

export type Activity = {
  id: string;
  title: string;
  periodStart: string | null;
  periodEnd: string | null;
  ongoing: boolean;
  skills: string[];
  category: Category | null;
  fields: { id: string; field: FieldName; value: string; source: Source }[];
};
export type Story = { id: string; type: string; value: string };

export async function listActivities(userId: string, limit = 200): Promise<Activity[]> {
  const result = await getPool().query<Activity>(
    `SELECT a.id, a.title, a.period_start AS "periodStart", a.period_end AS "periodEnd",
            a.ongoing, a.skills, a.category,
            COALESCE(jsonb_agg(jsonb_build_object(
                       'id', f.id::text, 'field', f.field, 'value', f.value, 'source', f.source) ORDER BY f.position)
                     FILTER (WHERE f.id IS NOT NULL), '[]') AS fields
       FROM activities a LEFT JOIN activity_fields f ON f.activity_id = a.id
      WHERE a.user_id = $1 AND a.withdrawn_at IS NULL
      GROUP BY a.id
      ORDER BY a.created_at DESC, a.id DESC
      LIMIT $2`,
    [userId, limit],
  );
  return result.rows;
}

export type ActivityFilter = { text: string; skill: string; category: string; from: string; to: string };

// 빈 조건은 보지 않는다. 기간은 조금이라도 겹치면 찾는다.
export function filterActivities(activities: Activity[], filter: ActivityFilter) {
  const text = filter.text.toLowerCase();
  return activities.filter((activity) => {
    const { title, skills, fields, periodStart, periodEnd, ongoing } = activity;
    const words = [title, ...skills, ...fields.map(({ value }) => value)].join("\n").toLowerCase();
    const start = periodStart ?? periodEnd;
    const end = ongoing ? "9999" : (periodEnd ?? periodStart);
    return (
      words.includes(text) &&
      (!filter.skill || skills.includes(filter.skill)) &&
      (!filter.category || activity.category === filter.category) &&
      // 연도만 아는 활동은 그해 전체로 본다.
      (!filter.from || (end !== null && end >= filter.from.slice(0, end.length))) &&
      (!filter.to || (start !== null && start.slice(0, filter.to.length) <= filter.to))
    );
  });
}

export async function getActivity(userId: string, activityId: string) {
  return (await listActivities(userId)).find((activity) => activity.id === activityId) ?? null;
}

// 활동을 직접 추가하거나(activityId가 null) 고친다. 고칠 활동이 없으면 false를 돌려준다.
export async function saveActivity(
  userId: string,
  activityId: string | null,
  input: z.infer<typeof EditActivity>,
): Promise<boolean> {
  return withTransaction(async (client) => {
    const values = [
      userId,
      input.title,
      input.periodStart,
      input.ongoing ? null : input.periodEnd,
      input.ongoing,
      input.skills,
      input.category,
    ];
    const saved = activityId
      ? await client.query<{ id: string }>(
          `UPDATE activities SET title = $2, period_start = $3, period_end = $4, ongoing = $5,
                  skills = $6, category = $7, updated_at = now()
            WHERE user_id = $1 AND id = $8 AND withdrawn_at IS NULL RETURNING id`,
          [...values, activityId],
        )
      : await client.query<{ id: string }>(
          `INSERT INTO activities
             (user_id, title, period_start, period_end, ongoing, skills, category)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
          values,
        );
    const id = saved.rows[0]?.id;
    if (!id) return false;

    // 사용자가 뺀 칸만 지운다. 고치는 동안 문서의 답변으로 새로 생긴 칸은 그대로 남는다.
    await client.query("DELETE FROM activity_fields WHERE activity_id = $1 AND id = ANY($2)", [
      id,
      input.removedFieldIds,
    ]);
    for (const { id: fieldId, field: name, value } of input.fields) {
      if (fieldId) {
        // 내용이 달라졌으면 원래 근거와 맞지 않으므로 직접 쓴 것으로 바꾼다.
        await client.query(
          `UPDATE activity_fields SET value = $3, quote = NULL, source = 'manual'
            WHERE activity_id = $1 AND id = $2 AND value <> $3`,
          [id, fieldId, value],
        );
      } else {
        await client.query(
          `INSERT INTO activity_fields (activity_id, field, position, value, source)
           SELECT $1, $2, COALESCE(max(position) + 1, 0), $3, 'manual'
             FROM activity_fields WHERE activity_id = $1`,
          [id, name, value],
        );
      }
    }
    return true;
  });
}

export async function deleteActivity(userId: string, activityId: string) {
  const result = await getPool().query("DELETE FROM activities WHERE id = $1 AND user_id = $2", [
    activityId,
    userId,
  ]);
  return result.rowCount === 1;
}

export async function listStories(userId: string, limit = 200): Promise<Story[]> {
  const result = await getPool().query<Story>(
    "SELECT id, type, value FROM stories WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT $2",
    [userId, limit],
  );
  return result.rows;
}

export type CollectResult = "ok" | "not_found" | "invalid";

// 제안의 주인은 일기나 파일의 주인이다.
const OWNED = `proposals p LEFT JOIN diaries d ON d.id = p.diary_id LEFT JOIN uploads u ON u.id = p.upload_id
  WHERE p.id = $1 AND COALESCE(d.user_id, u.user_id) = $2 AND p.status = 'pending'`;

type Found = Proposal & { diaryId: string | null };

// 처리한 제안에는 내용을 남기지 않는다.
const handledData = (data: object) => JSON.stringify({ marks: proposalMarks(data) });

// 제안을 승인한다. 여러 표를 함께 바꾸므로 트랜잭션으로 묶는다.
export async function collectProposal(
  userId: string,
  proposalId: string,
  body: unknown,
): Promise<CollectResult> {
  return withTransaction(async (client) => {
    const found = await client.query<Found>(
      `SELECT p.id, p.kind, p.data, p.diary_id AS "diaryId" FROM ${OWNED} FOR UPDATE OF p`,
      [proposalId, userId],
    );
    const proposal = found.rows[0];
    if (!proposal) return "not_found";
    const done = (column: "activity_id" | "story_id" | null, id: string | null) =>
      client.query(
        `UPDATE proposals SET status = 'collected', data = $2${column ? `, ${column} = $3` : ""} WHERE id = $1`,
        [proposalId, handledData(proposal.data), ...(column ? [id] : [])],
      );

    if (proposal.kind === "activity") {
      const parsed = CollectActivity.safeParse(body);
      if (!parsed.success) return "invalid";
      await done("activity_id", await collectActivity(client, userId, proposal, parsed.data));
    } else if (proposal.kind === "story") {
      const parsed = CollectStory.safeParse(body);
      if (!parsed.success) return "invalid";
      const same = parsed.data.value === proposal.data.value;
      const story = await client.query<{ id: string }>(
        `INSERT INTO stories (user_id, diary_id, type, value, quote, source)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [
          userId,
          proposal.diaryId,
          proposal.data.type,
          parsed.data.value,
          same ? proposal.data.quote : null,
          (same && proposal.data.source) || "manual",
        ],
      );
      await done("story_id", story.rows[0].id);
    } else {
      // 내 정보는 저장해 둔 제안을 그대로 쓰되, 내 정보 화면과 같은 규칙으로 한 번 더 검사한다.
      const parsed = ProfileInput.safeParse({ ...proposal.data, targetJob: "" });
      if (!parsed.success) return "invalid";
      await mergeProfile(client, userId, parsed.data);
      await done(null, null);
    }
    return "ok";
  });
}

async function collectActivity(
  client: PoolClient,
  userId: string,
  { diaryId, data }: Extract<Found, { kind: "activity" }>,
  input: z.infer<typeof CollectActivity>,
) {
  const values = [
    input.title,
    input.periodStart,
    input.ongoing ? null : input.periodEnd,
    input.ongoing,
    input.skills,
    data.traits,
  ];
  // 일기를 고쳐 다시 찾은 활동이면 원래 활동을 고친다. 문서의 답변과 직접 쓴 칸은 그대로 남는다.
  const replaced = data.replaces
    ? await client.query<{ id: string }>(
        `UPDATE activities SET title = $1, period_start = $2, period_end = $3, ongoing = $4,
                skills = $5, traits = $6, withdrawn_at = NULL, updated_at = now()
          WHERE user_id = $7 AND id = $8 AND withdrawn_at IS NOT NULL RETURNING id`,
        [...values, userId, data.replaces],
      )
    : null;
  let id = replaced?.rows[0]?.id;
  if (id) {
    await client.query("DELETE FROM activity_fields WHERE activity_id = $1 AND source = 'diary'", [id]);
  } else {
    const created = await client.query<{ id: string }>(
      `INSERT INTO activities
         (title, period_start, period_end, ongoing, skills, traits, user_id, diary_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [...values, userId, diaryId],
    );
    id = created.rows[0].id;
  }
  for (const { field, value } of input.fields) {
    // 근거 문장은 브라우저가 보낸 값이 아니라 저장해 둔 제안에서 가져온다.
    // 사용자가 내용을 고쳤으면 원래 근거와 맞지 않으므로 직접 쓴 것으로 표시한다.
    const original = data.fields.find((item) => item.field === field && item.value === value);
    await client.query(
      `INSERT INTO activity_fields (activity_id, field, position, value, quote, source)
       SELECT $1, $2, COALESCE(max(position) + 1, 0), $3, $4, $5
         FROM activity_fields WHERE activity_id = $1`,
      [id, field, value, original?.quote ?? null, original?.source ?? "manual"],
    );
  }
  return id;
}

export async function dismissProposal(userId: string, proposalId: string): Promise<boolean> {
  return withTransaction(async (client) => {
    const found = await client.query<{ data: { replaces?: string | null } }>(
      `SELECT p.data FROM ${OWNED} FOR UPDATE OF p`,
      [proposalId, userId],
    );
    const data = found.rows[0]?.data;
    if (!data) return false;
    await client.query("UPDATE proposals SET status = 'dismissed', data = $2 WHERE id = $1", [
      proposalId,
      handledData(data),
    ]);
    // 다시 수집하지 않기로 했으면, 기다리던 예전 활동도 지운다.
    await client.query(
      "DELETE FROM activities WHERE id = $1 AND user_id = $2 AND withdrawn_at IS NOT NULL",
      [data.replaces ?? null, userId],
    );
    return true;
  });
}
