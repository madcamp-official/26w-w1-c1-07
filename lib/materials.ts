import "server-only";
import type { Pool, PoolClient } from "pg";
import { FIELD_LABELS, formatPeriod, type FieldName } from "@/lib/activity-rules";

// 글의 재료 하나. ref는 문장이 어떤 재료를 근거로 썼는지 가리키는 번호다.
//   A3: 활동의 이름과 기간, F12: 활동의 칸, S5: 이야기 소재, Q7: 문서를 만들 때 한 답변
export type Material = {
  ref: string;
  group: string;
  label: string;
  text: string;
  title?: string; // 활동의 이름. A로 시작하는 재료에만 있다.
};

type ActivityRow = {
  id: string;
  title: string;
  periodStart: string | null;
  periodEnd: string | null;
  ongoing: boolean;
  skills: string[];
  fields: { id: string; field: FieldName; value: string; quote: string | null }[];
};

// 사용자가 승인한 활동과 이야기 소재를 모두 재료로 만든다. 승인하지 않은 제안은 들어가지 않는다.
export async function loadMaterials(db: Pool | PoolClient, userId: string): Promise<Material[]> {
  const activities = await db.query<ActivityRow>(
    `SELECT a.id, a.title, a.period_start AS "periodStart", a.period_end AS "periodEnd",
            a.ongoing, a.skills,
            COALESCE(jsonb_agg(jsonb_build_object(
                       'id', f.id::text, 'field', f.field, 'value', f.value, 'quote', f.quote)
                       ORDER BY f.position) FILTER (WHERE f.id IS NOT NULL), '[]') AS fields
       FROM activities a LEFT JOIN activity_fields f ON f.activity_id = a.id
      WHERE a.user_id = $1 AND a.withdrawn_at IS NULL
      GROUP BY a.id ORDER BY a.created_at DESC, a.id DESC LIMIT 60`,
    [userId],
  );
  const stories = await db.query<{ id: string; type: string; value: string; quote: string | null }>(
    `SELECT id, type, value, quote FROM stories
      WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT 100`,
    [userId],
  );
  const withQuote = (value: string, quote: string | null) =>
    quote && quote !== value ? `${value} (원문: ${quote})` : value;

  return [
    ...activities.rows.flatMap((activity): Material[] => {
      const group = `A${activity.id}`;
      const skills = activity.skills.length > 0 ? `, 기술: ${activity.skills.join(", ")}` : "";
      return [
        {
          ref: group,
          group,
          label: "활동",
          title: activity.title,
          text: `${activity.title} (${formatPeriod(activity)}${skills})`,
        },
        ...activity.fields.map((field) => ({
          ref: `F${field.id}`,
          group,
          label: FIELD_LABELS[field.field],
          text: withQuote(field.value, field.quote),
        })),
      ];
    }),
    ...stories.rows.map((story) => ({
      ref: `S${story.id}`,
      group: `S${story.id}`,
      label: `이야기 소재(${story.type})`,
      text: withQuote(story.value, story.quote),
    })),
  ];
}

export function formatMaterials(materials: Material[]) {
  return materials
    .map(({ ref, group, label, text }) => `${ref === group ? "" : "  "}[${ref}] ${label}: ${text}`)
    .join("\n");
}
