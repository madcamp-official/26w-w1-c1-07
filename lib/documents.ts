import "server-only";
import { logError } from "@/lib/log";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import type { PoolClient } from "pg";
import { formatPeriod } from "@/lib/activity-rules";
import { planDocument } from "@/lib/ai/plan-document";
import { translateNames } from "@/lib/ai/translate-names";
import type { Target } from "@/lib/ai/write-document";
import { getPool, withTransaction } from "@/lib/db";
import {
  TRAITS_EN,
  getParagraphs,
  hasKorean,
  localizeLabel,
  type Doc,
  type DocItem,
  type DocQuestion,
  type DocSummary,
  type DocSentence,
  type DocType,
  type Language,
} from "@/lib/document-rules";
import {
  toCheckedSentences,
  writeDrafts,
  type CheckedSentence,
  type Draft,
  type ItemMaterial,
  type WriteJob,
} from "@/lib/drafts";
import { loadMaterials } from "@/lib/materials";
import { getProfile } from "@/lib/profile";

// 서버가 꺼져 끝나지 못한 작업은 8분 뒤 실패로 본다.
const TIMED_OUT =
  "(status IN ('planning', 'writing') AND started_at < now() - interval '8 minutes')";
// 글을 쓴 뒤에 재료가 된 활동을 고쳤는지. 다시 수집하기를 기다리는 활동은 수집한 뒤에 알린다.
const OUTDATED = `EXISTS (SELECT 1 FROM activities used
  WHERE 'A' || used.id = ANY(i.refs) AND used.updated_at > i.written_at AND used.withdrawn_at IS NULL)`;
const SUMMARY = `id, type, language, target_job AS "targetJob", company, created_at AS "createdAt",
  CASE WHEN ${TIMED_OUT} THEN 'failed' ELSE status END AS status,
  EXISTS (SELECT 1 FROM document_items i WHERE i.document_id = documents.id AND ${OUTDATED}) AS outdated,
  EXISTS (SELECT 1 FROM document_items i JOIN document_sentences s ON s.document_item_id = i.id
           WHERE i.document_id = documents.id AND i.content IS NULL AND s.problem IS NOT NULL)
    AS "needsCheck"`;

// ── 읽기 ─────────────────────────────────────────────────────

export async function listDocuments(userId: string): Promise<DocSummary[]> {
  const result = await getPool().query<DocSummary>(
    `SELECT ${SUMMARY} FROM documents WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT 100`,
    [userId],
  );
  return result.rows;
}

export async function getDoc(userId: string, docId: string): Promise<Doc | null> {
  const pool = getPool();
  const doc = await pool.query<Omit<Doc, "questions" | "items">>(
    `SELECT ${SUMMARY}, notice, keywords, translations, posting IS NOT NULL AS "hasPosting" FROM documents WHERE id = $1 AND user_id = $2`,
    [docId, userId],
  );
  if (!doc.rows[0]) return null;

  const [questions, items, materials] = await Promise.all([
    pool.query<DocQuestion>(
      `SELECT q.id, i.title AS "itemTitle", q.question, a.title AS "activityTitle",
              d.content AS diary
         FROM document_questions q
         JOIN document_items i ON i.id = q.document_item_id
         LEFT JOIN activities a ON a.id = q.activity_id
         LEFT JOIN diaries d ON d.id = a.diary_id
        WHERE i.document_id = $1 ORDER BY q.position`,
      [docId],
    ),
    pool.query<
      Omit<DocItem, "sentences" | "draft" | "period"> & {
        activity: { periodStart: string | null; periodEnd: string | null; ongoing: boolean } | null;
        sentences: CheckedSentence[];
        draft: CheckedSentence[] | null;
      }
    >(
      `SELECT i.id, i.kind, i.title, i.activity_id AS "activityId",
              ${OUTDATED} AS outdated, i.draft,
              CASE WHEN a.id IS NOT NULL THEN jsonb_build_object(
                'periodStart', a.period_start, 'periodEnd', a.period_end, 'ongoing', a.ongoing)
              END AS activity,
              i.char_limit AS "charLimit", i.content,
              COALESCE((SELECT jsonb_agg(jsonb_build_object(
                                 'text', s.text, 'label', s.label, 'newParagraph', s.new_paragraph,
                                 'refs', s.refs, 'problem', s.problem) ORDER BY s.position)
                          FROM document_sentences s WHERE s.document_item_id = i.id), '[]') AS sentences
         FROM document_items i LEFT JOIN activities a ON a.id = i.activity_id
        WHERE i.document_id = $1 ORDER BY i.position`,
      [docId],
    ),
    loadDocMaterials(pool, userId, docId),
  ]);

  // 번호를 사람이 읽을 수 있는 근거로 바꾼다.
  const { language, translations } = doc.rows[0];
  const byRef = new Map(materials.map((material) => [material.ref, material]));
  const toSentence = ({ refs, ...sentence }: CheckedSentence): DocSentence => ({
    ...sentence,
    label: localizeLabel(sentence.label, language),
    problem:
      sentence.problem ??
      (language === "en" && hasKorean(sentence.text)
        ? "한국어 이름이 남아 있습니다. 공식 영문 이름으로 바꿔 주세요."
        : null),
    sources: refs.map((ref) => {
      const found = byRef.get(ref);
      return found
        ? { label: found.label, text: found.text }
        : { label: "삭제된 기록", text: "이 문장의 근거가 된 기록이 삭제되었습니다." };
    }),
  });
  return {
    ...doc.rows[0],
    questions: questions.rows,
    items: items.rows.map(({ activity, ...item }) => ({
      ...item,
      title: language === "en" ? (TRAITS_EN[item.title] ?? translations[item.title] ?? item.title) : item.title,
      period: activity && localizePeriod(formatPeriod(activity), language),
      sentences: item.sentences.map(toSentence),
      draft: item.draft?.map(toSentence) ?? null,
    })),
  };
}

export function localizePeriod(period: string, language: Language) {
  if (language === "ko") return period;
  return period
    .replace("기간 모름", "Dates unknown")
    .replace("시작일 모름", "unknown")
    .replace("종료일 모름", "unknown")
    .replace("진행 중", "Present");
}

// 활동과 이야기 소재에, 이 문서에만 쓰는 답변을 더한다.
async function loadDocMaterials(
  db: ReturnType<typeof getPool> | PoolClient,
  userId: string,
  docId: string,
): Promise<ItemMaterial[]> {
  const materials = await loadMaterials(db, userId);
  const answers = await db.query<{ id: string; itemId: string; question: string; answer: string }>(
    `SELECT q.id, q.document_item_id AS "itemId", q.question, q.answer
       FROM document_questions q JOIN document_items i ON i.id = q.document_item_id
      WHERE i.document_id = $1 AND q.answer IS NOT NULL
        AND q.activity_id IS NULL AND q.story_type IS NULL
      ORDER BY q.position`,
    [docId],
  );
  return [
    ...materials,
    ...answers.rows.map((row) => ({
      ref: `Q${row.id}`,
      group: `Q${row.id}`,
      label: "지원자의 답변",
      text: `${row.question} → ${row.answer}`,
      itemId: row.itemId,
    })),
  ];
}

// ── 사용자의 요청 ────────────────────────────────────────────

export type CreateResult = { id: string } | "no_materials" | "busy";
export type DocInput = {
  type: DocType;
  language: Language;
  targetJob: string;
  company: string | null;
  posting: string | null;
};

export async function createDoc(userId: string, input: DocInput): Promise<CreateResult> {
  const result = await insertDocs(userId, [input], false);
  return typeof result === "string" ? result : { id: result[0].id };
}

// 여러 기업의 문서를 한꺼번에 만든다. 문서는 따로 처리하므로 하나가 실패해도 나머지는 완성된다.
export async function createDocs(userId: string, inputs: DocInput[]) {
  const result = await insertDocs(userId, inputs, true);
  return typeof result === "string" ? result : ("ok" as const);
}

async function insertDocs(userId: string, inputs: DocInput[], skipQuestions: boolean) {
  const result = await withTransaction(async (client) => {
    // 사용자 줄을 잠가, 버튼을 두 번 눌러도 비용이 드는 작업이 한 번만 시작되게 한다.
    await client.query("SELECT 1 FROM users WHERE id = $1 FOR UPDATE", [userId]);
    const state = await client.query<{ busy: boolean; ready: boolean }>(
      `SELECT EXISTS (SELECT 1 FROM documents WHERE user_id = $1
                         AND status IN ('planning', 'writing') AND NOT ${TIMED_OUT}) AS busy,
              EXISTS (SELECT 1 FROM activities WHERE user_id = $1 AND withdrawn_at IS NULL) AS ready`,
      [userId],
    );
    if (!state.rows[0].ready) return "no_materials" as const;
    if (state.rows[0].busy) return "busy" as const;

    const docs: { id: string; runId: string }[] = [];
    for (const { type, language, targetJob, company, posting } of inputs) {
      const runId = randomUUID();
      const doc = await client.query<{ id: string }>(
        `INSERT INTO documents
           (user_id, type, language, target_job, company, posting, skip_questions, status, run_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'planning', $8) RETURNING id`,
        [userId, type, language, targetJob, company, posting, skipQuestions, runId],
      );
      docs.push({ id: doc.rows[0].id, runId });
    }
    return docs;
  });
  if (typeof result !== "string") after(() => runQueue(result));
  return result;
}

// AI 회사의 요청 제한에 걸리지 않도록 세 개씩만 함께 만든다.
async function runQueue(docs: { id: string; runId: string }[]) {
  const queue = [...docs];
  const work = async () => {
    for (let doc = queue.shift(); doc; doc = queue.shift()) await runPlanning(doc.id, doc.runId);
  };
  await Promise.all([work(), work(), work()]);
}

// 답변을 저장하고 글쓰기를 시작한다. 답은 활동이나 이야기 소재에도 남겨 다음 문서에서 다시 묻지 않는다.
export async function answerDoc(
  userId: string,
  docId: string,
  answers: Map<string, string>,
): Promise<boolean> {
  const runId = randomUUID();
  const started = await withTransaction(async (client) => {
    const doc = await client.query(
      "SELECT 1 FROM documents WHERE id = $1 AND user_id = $2 AND status = 'asking' FOR UPDATE",
      [docId, userId],
    );
    if (!doc.rows[0]) return false;

    const questions = await client.query<{
      id: string;
      itemId: string;
      activityId: string | null;
      field: string | null;
      storyType: string | null;
      question: string;
    }>(
      `SELECT q.id, q.question, q.document_item_id AS "itemId", q.activity_id AS "activityId", q.field,
              q.story_type AS "storyType"
         FROM document_questions q JOIN document_items i ON i.id = q.document_item_id
        WHERE i.document_id = $1 ORDER BY q.position`,
      [docId],
    );
    for (const question of questions.rows) {
      const answer = answers.get(question.id);
      if (!answer) continue; // 건너뛴 질문
      await client.query("UPDATE document_questions SET answer = $2 WHERE id = $1", [
        question.id,
        answer,
      ]);
      // 답만 보면 무엇에 대한 답인지 알 수 없으므로, 근거에는 질문도 함께 남긴다.
      const quote = `${question.question} → ${answer}`;
      if (question.activityId && question.field) {
        await client.query(
          `INSERT INTO activity_fields (activity_id, field, position, value, quote, source)
           SELECT $1, $2, COALESCE(max(position) + 1, 0), $3, $4, 'answer'
             FROM activity_fields WHERE activity_id = $1`,
          [question.activityId, question.field, answer, quote],
        );
      } else if (question.storyType) {
        const story = await client.query<{ id: string }>(
          `INSERT INTO stories (user_id, type, value, quote, source)
           VALUES ($1, $2, $3, $4, 'answer') RETURNING id`,
          [userId, question.storyType, answer, quote],
        );
        // 새 이야기 소재를 이 항목의 재료에 더한다.
        await client.query("UPDATE document_items SET refs = array_append(refs, $2) WHERE id = $1", [
          question.itemId,
          `S${story.rows[0].id}`,
        ]);
      }
    }
    await client.query(
      "UPDATE documents SET status = 'writing', run_id = $2, started_at = now() WHERE id = $1",
      [docId, runId],
    );
    return true;
  });
  if (started) after(() => runWriting(docId, runId));
  return started;
}

// 실패한 단계부터 다시 시작한다. 이미 완성한 항목은 다시 쓰지 않는다.
export async function retryDoc(userId: string, docId: string): Promise<boolean> {
  const runId = randomUUID();
  const result = await getPool().query<{ status: string }>(
    `UPDATE documents
        SET run_id = $3, started_at = now(),
            status = CASE WHEN EXISTS (SELECT 1 FROM document_items
                                        WHERE document_id = documents.id)
                          THEN 'writing' ELSE 'planning' END,
            notice = NULL
      WHERE id = $1 AND user_id = $2
        AND (status = 'failed' OR ${TIMED_OUT}
             OR (status = 'done' AND EXISTS (
                   SELECT 1 FROM document_items i WHERE i.document_id = documents.id AND i.content IS NULL
                      AND NOT EXISTS (SELECT 1 FROM document_sentences s WHERE s.document_item_id = i.id))))
      RETURNING status`,
    [docId, userId, runId],
  );
  const status = result.rows[0]?.status;
  if (status === "planning") after(() => runPlanning(docId, runId));
  if (status === "writing") after(() => runWriting(docId, runId));
  return status !== undefined;
}

// 항목의 글을 직접 고친다. content가 NULL이면 AI가 쓴 글로 되돌린다.
export async function updateItem(userId: string, itemId: string, content: string | null) {
  const result = await getPool().query(
    `UPDATE document_items i SET content = $3 FROM documents e
      WHERE i.id = $1 AND e.id = i.document_id AND e.user_id = $2 AND e.status = 'done'`,
    [itemId, userId, content],
  );
  return result.rowCount === 1;
}

// 항목 하나를 다시 쓴다. activityId가 있으면 포트폴리오의 대표 활동을 그 활동으로 바꾼다.
// 새 글이 완성될 때까지 이전 글을 지우지 않는다.
export async function rewriteItem(userId: string, itemId: string, activityId: string | null) {
  const runId = randomUUID();
  const result = await getPool().query<{ id: string }>(
    `UPDATE documents d SET status = 'writing', run_id = $4, started_at = now(), notice = NULL
       FROM document_items i
      WHERE i.id = $2 AND d.id = i.document_id AND d.user_id = $1 AND d.status = 'done'
        AND ($3::bigint IS NULL OR (
              i.kind = 'activity'
              AND EXISTS (SELECT 1 FROM activities a WHERE a.id = $3 AND a.user_id = $1)
              -- 이미 다른 대표 활동으로 쓰고 있으면 바꾸지 않는다.
              AND NOT EXISTS (SELECT 1 FROM document_items other
                               WHERE other.document_id = d.id AND other.activity_id = $3)))
      RETURNING d.id`,
    [userId, itemId, activityId, runId],
  );
  const docId = result.rows[0]?.id;
  if (docId) after(() => runRewrite(docId, runId, itemId, activityId));
  return docId !== undefined;
}

export async function deleteDoc(userId: string, docId: string) {
  const result = await getPool().query("DELETE FROM documents WHERE id = $1 AND user_id = $2", [
    docId,
    userId,
  ]);
  return result.rowCount === 1;
}

// ── 뒤에서 실행하는 작업 ─────────────────────────────────────

type ItemRow = WriteJob & { written: boolean };
type RunTarget = Target & { type: DocType; skipQuestions: boolean };

async function loadRun(docId: string, runId: string) {
  const doc = await getPool().query<RunTarget>(
    // 차례를 기다리던 문서는 지금부터 시간을 잰다.
    `UPDATE documents SET started_at = now() WHERE id = $1 AND run_id = $2
     RETURNING type, user_id AS "userId", target_job AS "targetJob", company, language, posting,
               skip_questions AS "skipQuestions"`,
    [docId, runId],
  );
  if (!doc.rows[0]) return null; // 그사이 지웠거나 새로 시작했다.
  const items = await getPool().query<ItemRow>(
    `SELECT id, kind, title, guide, char_limit AS "charLimit", refs, focus,
            content IS NOT NULL
              OR EXISTS (SELECT 1 FROM document_sentences s WHERE s.document_item_id = i.id) AS written
       FROM document_items i WHERE document_id = $1 ORDER BY position`,
    [docId],
  );
  return { target: doc.rows[0], items: items.rows };
}

// 지금 실행하는 작업이 가장 새로운 것일 때만 결과를 저장한다.
async function saveRun(
  docId: string,
  runId: string,
  status: "asking" | "writing" | "done",
  save: (client: PoolClient) => Promise<void>,
) {
  await withTransaction(async (client) => {
    const current = await client.query(
      "SELECT 1 FROM documents WHERE id = $1 AND run_id = $2 FOR UPDATE",
      [docId, runId],
    );
    if (!current.rows[0]) return;
    await save(client);
    await client.query("UPDATE documents SET status = $2 WHERE id = $1", [docId, status]);
  });
}

async function markFailed(docId: string, runId: string, error: unknown) {
  logError("문서 만들기 실패", error);
  await getPool()
    .query("UPDATE documents SET status = 'failed' WHERE id = $1 AND run_id = $2", [docId, runId])
    .catch((dbError) => logError("실패를 기록하지 못함", dbError));
}

async function runPlanning(docId: string, runId: string) {
  try {
    const run = await loadRun(docId, runId);
    if (!run) return;
    const { target } = run;
    const materials = await loadMaterials(getPool(), target.userId);
    const plan = await planDocument(target.type, target, materials);

    await saveRun(docId, runId, target.skipQuestions ? "writing" : "asking", async (client) => {
      const itemIds: string[] = [];
      for (const [position, item] of plan.items.entries()) {
        const saved = await client.query<{ id: string }>(
          // 그사이 지운 활동이면 activity_id에 NULL이 들어간다.
          `INSERT INTO document_items
             (document_id, position, kind, title, guide, char_limit, refs, focus, activity_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, (SELECT id FROM activities WHERE id = $9))
           RETURNING id`,
          [
            docId,
            position,
            item.kind,
            item.title,
            item.guide,
            item.charLimit,
            item.refs,
            item.focus,
            item.activityId,
          ],
        );
        itemIds.push(saved.rows[0].id);
      }
      if (target.skipQuestions) return;
      for (const [position, q] of plan.questions.entries()) {
        await client.query(
          `INSERT INTO document_questions
             (document_item_id, position, question, activity_id, field, story_type)
           VALUES ($1, $2, $3, (SELECT id FROM activities WHERE id = $4), $5, $6)`,
          [itemIds[q.itemIndex], position, q.question, q.activityId, q.field, q.storyType],
        );
      }
    });
    if (target.skipQuestions) await runWriting(docId, runId);
  } catch (error) {
    await markFailed(docId, runId, error);
  }
}

async function runWriting(docId: string, runId: string) {
  try {
    const run = await loadRun(docId, runId);
    if (!run) return;
    const todo = run.items.filter((item) => !item.written);
    const { target } = run;
    const materials = await loadDocMaterials(getPool(), target.userId, docId);
    const [drafts, translations] = await Promise.all([
      writeDrafts(target, todo, run.items, materials),
      target.language === "en" ? translateFacts(target.userId) : {},
    ]);
    if (drafts.length === 0 && todo.length > 0) throw new Error("모든 항목을 쓰지 못했습니다.");
    await saveRun(docId, runId, "done", async (client) => {
      for (const draft of drafts) await saveDraft(client, target, draft);
      await client.query("UPDATE documents SET translations = translations || $2 WHERE id = $1", [
        docId,
        JSON.stringify(translations),
      ]);
    });
  } catch (error) {
    await markFailed(docId, runId, error);
  }
}

// 영문 문서에서 그대로 나열하는 이름을 영어로 바꿔 둔다. 실패해도 문서는 완성하고 한글로 남긴다.
async function translateFacts(userId: string): Promise<Record<string, string>> {
  try {
    const [profile, activities] = await Promise.all([
      getProfile(userId),
      getPool().query<{ names: string[] }>(
        `SELECT a.title || a.skills || ARRAY(SELECT value FROM activity_fields f
                                             WHERE f.activity_id = a.id AND f.field = 'award') AS names
           FROM activities a WHERE a.user_id = $1 AND a.withdrawn_at IS NULL
          ORDER BY a.created_at DESC LIMIT 60`,
        [userId],
      ),
    ]);
    return await translateNames(userId, [
      ...profile.entries.flatMap(({ title, detail }) => [title, detail]),
      ...activities.rows.flatMap(({ names }) => names),
    ]);
  } catch (error) {
    logError("영문 이름 바꾸기 실패", error);
    return {};
  }
}

async function runRewrite(
  docId: string,
  runId: string,
  itemId: string,
  activityId: string | null,
) {
  let title = "";
  try {
    const run = await loadRun(docId, runId);
    const item = run?.items.find(({ id }) => id === itemId);
    if (!run || !item) return;
    title = item.title;
    // 예전 활동이나 고치기 전 내용에 맞춘 안내는 쓰지 않는다.
    item.focus = null;
    if (activityId) {
      const found = await getPool().query<{ title: string }>(
        "SELECT title FROM activities WHERE id = $1 AND user_id = $2",
        [activityId, run.target.userId],
      );
      if (!found.rows[0]) throw new Error("바꿀 활동이 없습니다.");
      item.title = found.rows[0].title;
      item.refs = [`A${activityId}`];
    }
    const materials = await loadDocMaterials(getPool(), run.target.userId, docId);
    const [draft] = await writeDrafts(run.target, [item], run.items, materials, { best: true });
    if (!draft) throw new Error("항목을 다시 쓰지 못했습니다.");
    const translations =
      run.target.language === "en" && activityId
        ? await translateNames(run.target.userId, [item.title]).catch(() => ({}))
        : {};

    await saveRun(docId, runId, "done", async (client) => {
      await client.query("DELETE FROM document_sentences WHERE document_item_id = $1", [itemId]);
      await client.query(
        `UPDATE document_items
            SET title = $2, refs = $3, focus = NULL, content = NULL, draft = NULL,
                activity_id = CASE WHEN $4::bigint IS NULL THEN activity_id
                                   ELSE (SELECT id FROM activities WHERE id = $4) END
          WHERE id = $1`,
        [itemId, item.title, item.refs, activityId],
      );
      await saveDraft(client, run.target, draft);
      await client.query("UPDATE documents SET translations = translations || $2 WHERE id = $1", [
        docId,
        JSON.stringify(translations),
      ]);
    });
  } catch (error) {
    // 이전 글이 남아 있으므로 문서를 실패로 두지 않고, 바꾸지 못했다는 안내만 남긴다.
    logError("항목 다시 쓰기 실패", error);
    await getPool()
      .query(
        "UPDATE documents SET status = 'done', notice = $3 WHERE id = $1 AND run_id = $2",
        [docId, runId, `'${title}' 항목을 다시 쓰지 못했습니다. 이전 글은 그대로 있습니다.`],
      )
      .catch((dbError) => logError("실패를 기록하지 못함", dbError));
  }
}

async function saveDraft(client: PoolClient, target: Target, draft: Draft) {
  await insertSentences(client, draft.item.id, toCheckedSentences(draft, target));
  // 쓰는 동안 고친 활동도 알아볼 수 있도록 끝난 시각이 아니라 시작한 시각을 남긴다.
  await client.query(
    `UPDATE document_items i SET written_at = d.started_at
       FROM documents d WHERE i.id = $1 AND d.id = i.document_id`,
    [draft.item.id],
  );
}

async function insertSentences(client: PoolClient, itemId: string, sentences: CheckedSentence[]) {
  for (const [position, row] of sentences.entries()) {
    await client.query(
      `INSERT INTO document_sentences
         (document_item_id, position, text, label, new_paragraph, refs, problem)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [itemId, position, row.text, row.label, row.newParagraph, row.refs, row.problem],
    );
  }
}

// ── 활동 동기화 ──────────────────────────────────────────────

// 고친 활동을 쓰는 항목을 새로 써서 미리 보기로 둔다. 지금 글은 바꾸지 않는다.
export async function syncDoc(userId: string, docId: string) {
  const runId = randomUUID();
  const result = await getPool().query(
    `UPDATE documents SET status = 'writing', run_id = $3, started_at = now(), notice = NULL
      WHERE id = $1 AND user_id = $2 AND status = 'done'
        AND EXISTS (SELECT 1 FROM document_items i WHERE i.document_id = documents.id AND ${OUTDATED})`,
    [docId, userId, runId],
  );
  if (result.rowCount === 0) return false;
  after(() => runSync(docId, runId));
  return true;
}

async function runSync(docId: string, runId: string) {
  try {
    const run = await loadRun(docId, runId);
    if (!run) return;
    const { target } = run;
    const doc = await getDoc(target.userId, docId);
    const jobs = run.items.flatMap((row): WriteJob[] => {
      const item = doc?.items.find(({ id }) => id === row.id);
      if (!item?.outdated) return [];
      // 직접 고친 글은 문단을, AI가 쓴 글은 문장을 한 줄로 보낸다.
      const sentences = getParagraphs(item).flatMap((paragraph) =>
        item.content !== null
          ? [[paragraph.label, paragraph.sentences[0].text].filter(Boolean).join(": ")]
          : paragraph.sentences.map(({ text }) => text),
      );
      return [{ ...row, current: { sentences, edited: item.content !== null } }];
    });
    const materials = await loadDocMaterials(getPool(), target.userId, docId);
    const drafts = await writeDrafts(target, jobs, run.items, materials);
    await saveRun(docId, runId, "done", async (client) => {
      for (const draft of drafts) {
        const item = doc?.items.find(({ id }) => id === draft.item.id);
        const sentences = toCheckedSentences(draft, target);
        const plain = (list: { text: string }[]) => list.map(({ text }) => text).join("").replace(/\s/g, "");
        const before = item ? getParagraphs(item).flatMap((paragraph) => paragraph.sentences) : [];
        // 바뀐 것이 없으면 물어보지 않고 맞춘 것으로 적는다.
        const same = sentences.length === 0 || plain(before) === plain(sentences);
        await client.query(
          same
            ? `UPDATE document_items i SET draft = NULL, written_at = d.started_at
                 FROM documents d WHERE i.id = $1 AND d.id = i.document_id`
            : "UPDATE document_items SET draft = $2 WHERE id = $1",
          same ? [draft.item.id] : [draft.item.id, JSON.stringify(sentences)],
        );
      }
      const failed = jobs.length - drafts.length;
      if (failed > 0) {
        await client.query("UPDATE documents SET notice = $2 WHERE id = $1", [
          docId,
          `${failed}개 항목을 동기화하지 못했습니다. 이전 글은 그대로 있습니다.`,
        ]);
      }
    });
  } catch (error) {
    logError("동기화 실패", error);
    await getPool()
      .query("UPDATE documents SET status = 'done', notice = $3 WHERE id = $1 AND run_id = $2", [
        docId,
        runId,
        "활동을 동기화하지 못했습니다. 이전 글은 그대로 있습니다.",
      ])
      .catch((dbError) => logError("실패를 기록하지 못함", dbError));
  }
}

// 미리 보기를 반영하거나(apply) 지금 글을 그대로 둔다. 어느 쪽이든 다시 알리지 않는다.
export async function settleDraft(userId: string, itemId: string, apply: boolean) {
  return withTransaction(async (client) => {
    const found = await client.query<{ draft: CheckedSentence[] }>(
      `SELECT i.draft FROM document_items i JOIN documents d ON d.id = i.document_id
        WHERE i.id = $1 AND d.user_id = $2 AND d.status = 'done' AND i.draft IS NOT NULL
          FOR UPDATE OF i`,
      [itemId, userId],
    );
    const draft = found.rows[0]?.draft;
    if (!draft) return false;
    if (apply) {
      await client.query("DELETE FROM document_sentences WHERE document_item_id = $1", [itemId]);
      await insertSentences(client, itemId, draft);
      await client.query("UPDATE document_items SET content = NULL WHERE id = $1", [itemId]);
    }
    // 동기화를 시작한 뒤에 또 고친 활동은 다시 알려야 하므로, 시작한 시각을 남긴다.
    await client.query(
      `UPDATE document_items i SET draft = NULL, written_at = d.started_at
         FROM documents d WHERE i.id = $1 AND d.id = i.document_id`,
      [itemId],
    );
    return true;
  });
}

// 이력서에 넣을 역량 키워드를 정한다.
export async function setKeywords(userId: string, docId: string, keywords: string[]) {
  const result = await getPool().query(
    "UPDATE documents SET keywords = $3 WHERE id = $1 AND user_id = $2 AND type = 'resume'",
    [docId, userId, keywords],
  );
  return result.rowCount === 1;
}
