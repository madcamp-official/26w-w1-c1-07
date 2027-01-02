import "server-only";
import type { PoolClient } from "pg";
import data from "@/lib/demo/data.json";
import { proposalMarks } from "@/lib/proposal-marks";

// 예시 계정의 기록. 사람, 학교, 회사는 모두 지어냈고 내용은 data.json에 있다.
// 근거의 번호는 data.json 안의 순서로 적혀 있어, 저장하면서 새로 생긴 번호로 바꾼다.
//   A3 = 네 번째 활동, F3.0 = 네 번째 활동의 첫 번째 칸, S1 = 두 번째 이야기 소재
export async function seedDemo(client: PoolClient, userId: string) {
  // 여러 줄을 SQL 한 번으로 저장한다. columns는 JSON에서 꺼낼 이름과 형식이다.
  const insert = async <T extends object>(sql: string, columns: string, rows: object[]) =>
    (
      await client.query<T>(sql.replace("ROWS", `jsonb_to_recordset($2) AS r(${columns})`), [
        userId,
        JSON.stringify(rows),
      ])
    ).rows;

  await client.query("UPDATE users SET decorations = $2 WHERE id = $1", [userId, data.decorations]);
  await client.query("INSERT INTO profiles (user_id, target_job) VALUES ($1, $2)", [userId, data.targetJob]);
  await insert(
    `INSERT INTO profile_entries (user_id, kind, position, title, detail, period_start, period_end)
     SELECT $1, kind, position, title, detail, "periodStart", "periodEnd" FROM ROWS`,
    `kind text, position int, title text, detail text, "periodStart" text, "periodEnd" text`,
    data.entries.map((entry, position) => ({ ...entry, position })),
  );
  await insert(
    "INSERT INTO plans (user_id, kind, title, date, done) SELECT $1, kind, title, date, done FROM ROWS",
    "kind text, title text, date date, done boolean",
    data.plans,
  );
  await insert(
    `INSERT INTO applications (user_id, title, organizer, deadline, status, note, created_at)
     SELECT $1, title, organizer, deadline, status, note, "createdAt" FROM ROWS`,
    `title text, organizer text, deadline date, status text, note text, "createdAt" timestamptz`,
    data.applications,
  );

  // 아직 오지 않은 날의 일기는 넣지 않는다.
  const diaries = await insert<{ id: string; day: string }>(
    `INSERT INTO diaries (user_id, content, created_at, updated_at)
     SELECT $1, content, "createdAt", "createdAt" FROM ROWS WHERE "createdAt" <= now() ORDER BY "createdAt"
     RETURNING id, (created_at AT TIME ZONE 'Asia/Seoul')::date::text AS day`,
    `content text, "createdAt" timestamptz`,
    data.diaries,
  );
  const diaryIds = diaries.map(({ id }) => id);
  const diaryOf = new Map(diaries.map(({ id, day }) => [day, id]));
  const timeOf = new Map(data.diaries.map(({ day, createdAt }) => [day, createdAt]));
  await client.query("INSERT INTO record_days (user_id, day) SELECT $1, unnest($2::date[])", [
    userId,
    [...diaryOf.keys()],
  ]);
  // 모두 분석이 끝난 일기로 둔다. 그러지 않으면 분석을 기다리는 일기로 보인다.
  await client.query(
    `INSERT INTO analyses (diary_id, status, run_id)
     SELECT unnest($1::bigint[]), 'done', gen_random_uuid()`,
    [diaryIds],
  );

  const activities = await insert<{ id: string; title: string }>(
    `INSERT INTO activities (user_id, diary_id, title, period_start, period_end, ongoing, skills, traits,
                             category, job_fit, job_fit_for, created_at, updated_at, traits_at)
     SELECT $1, "diaryId", title, "periodStart", "periodEnd", "periodEnd" IS NULL, skills, traits,
            category, "jobFit", "targetJob", at, at, at
       FROM ROWS ORDER BY at RETURNING id, title`,
    `"diaryId" bigint, title text, "periodStart" text, "periodEnd" text, skills text[], traits text[],
     category text, "jobFit" boolean, "targetJob" text, at timestamptz`,
    data.activities.map((activity) => ({
      ...activity,
      diaryId: diaryOf.get(activity.day),
      targetJob: data.targetJob,
      at: timeOf.get(activity.day),
    })),
  );
  const activityOf = new Map(activities.map(({ id, title }) => [title, id]));
  const activityIds = data.activities.map(({ title }) => activityOf.get(title));
  const fields = await insert<{ id: string; activityId: string; position: number }>(
    `INSERT INTO activity_fields (activity_id, field, position, value, quote, source)
     SELECT a.id, field, position, value, quote, CASE WHEN quote IS NULL THEN 'manual' ELSE 'diary' END
       FROM ROWS JOIN activities a ON a.id = r."activityId" AND a.user_id = $1
     RETURNING id, activity_id AS "activityId", position`,
    `"activityId" bigint, field text, position int, value text, quote text`,
    data.activities.flatMap((activity, index) =>
      activity.fields.map((field, position) => ({ ...field, position, activityId: activityIds[index] })),
    ),
  );
  const stories = await insert<{ id: string; value: string }>(
    `INSERT INTO stories (user_id, diary_id, type, value, quote, source, created_at)
     SELECT $1, "diaryId", type, value, quote, 'diary', at FROM ROWS RETURNING id, value`,
    `"diaryId" bigint, type text, value text, quote text, at timestamptz`,
    data.stories.map((story) => ({ ...story, diaryId: diaryOf.get(story.day), at: timeOf.get(story.day) })),
  );

  // 일기마다 활동을 이미 수집했다고 적어 둔다. 처리한 제안에는 내용 대신 알아볼 표시만 남긴다.
  await client.query(
    `INSERT INTO proposals (diary_id, kind, status, data, activity_id, story_id)
     SELECT "diaryId", kind, 'collected', jsonb_build_object('marks', marks), "activityId", "storyId"
       FROM jsonb_to_recordset($1) AS r("diaryId" bigint, kind text, marks jsonb, "activityId" bigint, "storyId" bigint)`,
    [
      JSON.stringify([
        ...data.activities.map((activity, index) => ({
          diaryId: diaryOf.get(activity.day),
          kind: "activity",
          marks: proposalMarks(activity),
          activityId: activityIds[index],
        })),
        ...data.stories.map((story) => ({
          diaryId: diaryOf.get(story.day),
          kind: "story",
          marks: proposalMarks(story),
          storyId: stories.find(({ value }) => value === story.value)?.id,
        })),
      ]),
    ],
  );

  const refs = new Map<string, string>();
  activityIds.forEach((id, index) => refs.set(`A${index}`, `A${id}`));
  for (const { id, activityId, position } of fields) {
    refs.set(`F${activityIds.indexOf(activityId)}.${position}`, `F${id}`);
  }
  data.stories.forEach(({ value }, index) =>
    refs.set(`S${index}`, `S${stories.find((story) => story.value === value)?.id}`),
  );
  const newRefs = (list: string[] | null) => list && list.map((ref) => refs.get(ref) ?? ref);

  for (const doc of data.documents) {
    const saved = await client.query<{ id: string }>(
      `INSERT INTO documents (user_id, type, language, target_job, company, posting, keywords, translations,
                              status, run_id, started_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'done', gen_random_uuid(), $9, $9) RETURNING id`,
      [
        userId,
        doc.type,
        doc.language,
        doc.targetJob,
        doc.company,
        doc.posting,
        doc.keywords,
        doc.translations,
        doc.createdAt,
      ],
    );
    const items = await insert<{ id: string; position: number }>(
      `INSERT INTO document_items (document_id, position, kind, title, guide, char_limit, focus, refs,
                                   activity_id, written_at)
       SELECT d.id, position, r.kind, r.title, guide, "charLimit", focus, refs, "activityId", d.created_at
         FROM ROWS JOIN documents d ON d.id = r."documentId" AND d.user_id = $1
       RETURNING id, position`,
      `"documentId" bigint, position int, kind text, title text, guide text, "charLimit" int, focus text,
       refs text[], "activityId" bigint`,
      doc.items.map((item, position) => ({
        ...item,
        position,
        documentId: saved.rows[0].id,
        refs: newRefs(item.refs),
        activityId: item.activity === null ? null : activityIds[item.activity],
      })),
    );
    const itemOf = new Map(items.map(({ id, position }) => [position, id]));
    await client.query(
      `INSERT INTO document_sentences (document_item_id, position, text, label, new_paragraph, refs, problem)
       SELECT "itemId", position, text, label, "newParagraph", refs, problem
         FROM jsonb_to_recordset($1) AS r("itemId" bigint, position int, text text, label text,
                                          "newParagraph" boolean, refs text[], problem text)`,
      [
        JSON.stringify(
          doc.items.flatMap((item, index) =>
            item.sentences.map((sentence, position) => ({
              ...sentence,
              position,
              itemId: itemOf.get(index),
              refs: newRefs(sentence.refs),
            })),
          ),
        ),
      ],
    );
  }
}
