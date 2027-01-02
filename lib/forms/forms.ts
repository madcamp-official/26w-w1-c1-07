import "server-only";
import { logError } from "@/lib/log";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { listActivities } from "@/lib/activities";
import { formatPeriod } from "@/lib/activity-rules";
import { planForm, type FormBlank } from "@/lib/ai/plan-form";
import type { Target } from "@/lib/ai/write-document";
import { getPool, withTransaction } from "@/lib/db";
import { getItemText } from "@/lib/document-rules";
import { toCheckedSentences, writeDrafts, type WriteJob } from "@/lib/drafts";
import { FileError, type ReceivedFile } from "@/lib/files/open-file";
import type { Editable } from "@/lib/files/paragraphs";
import { fillTemplate, readTemplate } from "@/lib/forms/template";
import { loadMaterials } from "@/lib/materials";
import { getProfile } from "@/lib/profile";
import {
  CONTACT_NAMES,
  formatEntryPeriod,
  type Contact,
  type ContactName,
  type Profile,
} from "@/lib/profile-rules";

const TIMED_OUT = "(status = 'reading' AND started_at < now() - interval '10 minutes')";
const COLUMNS = `id, name, format, target_job AS "targetJob", company, message, created_at AS "createdAt",
  CASE WHEN ${TIMED_OUT} THEN 'failed' ELSE status END AS status`;

export type FormSummary = {
  id: string;
  name: string;
  format: Editable;
  targetJob: string;
  company: string | null;
  status: "reading" | "done" | "failed";
  message: string | null;
  createdAt: Date;
};
export type FormField = {
  id: string;
  label: string;
  value: string;
  charLimit: number | null;
  problem: string | null;
  // 이름이나 연락처가 들어갈 칸. 값은 서버에 없고 브라우저에 있다.
  contact: ContactName | null;
};

export async function listForms(userId: string) {
  const result = await getPool().query<FormSummary>(
    `SELECT ${COLUMNS} FROM forms WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT 50`,
    [userId],
  );
  return result.rows;
}

export async function getForm(userId: string, id: string) {
  const form = await getPool().query<FormSummary>(
    `SELECT ${COLUMNS} FROM forms WHERE id = $1 AND user_id = $2`,
    [id, userId],
  );
  if (!form.rows[0]) return null;
  const fields = await getPool().query<FormField>(
    `SELECT id, label, value, char_limit AS "charLimit", problem, contact FROM form_fields
      WHERE form_id = $1 ORDER BY position`,
    [id],
  );
  return { ...form.rows[0], fields: fields.rows };
}

export async function createForm(
  userId: string,
  file: ReceivedFile & { format: Editable },
  targetJob: string,
  company: string | null,
): Promise<"ok" | "busy"> {
  readTemplate(file.format, file.data); // 열 수 없는 파일이면 여기서 바로 알린다.
  const runId = randomUUID();
  const id = await withTransaction(async (client) => {
    await client.query("SELECT 1 FROM users WHERE id = $1 FOR UPDATE", [userId]);
    const busy = await client.query(
      `SELECT 1 FROM forms WHERE user_id = $1 AND status = 'reading' AND NOT ${TIMED_OUT}`,
      [userId],
    );
    if (busy.rowCount) return null;
    const saved = await client.query<{ id: string }>(
      `INSERT INTO forms (user_id, name, format, data, target_job, company, status, run_id)
       VALUES ($1, $2, $3, $4, $5, $6, 'reading', $7) RETURNING id`,
      [userId, file.name, file.format, file.data, targetJob, company, runId],
    );
    return saved.rows[0].id;
  });
  if (!id) return "busy";
  after(() => runForm(id, runId));
  return "ok";
}

export async function retryForm(userId: string, id: string) {
  const runId = randomUUID();
  const result = await getPool().query(
    `UPDATE forms SET status = 'reading', run_id = $3, started_at = now(), message = NULL
      WHERE id = $1 AND user_id = $2 AND (status = 'failed' OR ${TIMED_OUT})`,
    [id, userId, runId],
  );
  if (result.rowCount === 0) return false;
  after(() => runForm(id, runId));
  return true;
}

// 고친 칸을 저장한다. 직접 확인한 칸이므로 확인 표시를 지운다.
export async function saveForm(
  userId: string,
  id: string,
  fields: { id: string; value: string }[],
) {
  return withTransaction(async (client) => {
    const form = await client.query(
      "SELECT 1 FROM forms WHERE id = $1 AND user_id = $2 AND status = 'done' FOR UPDATE",
      [id, userId],
    );
    if (form.rowCount === 0) return false;
    for (const field of fields) {
      await client.query(
        `UPDATE form_fields SET value = $3, problem = CASE WHEN $3 = '' THEN problem END
          WHERE id = $1 AND form_id = $2 AND value <> $3 AND contact IS NULL`,
        [field.id, id, field.value],
      );
    }
    return true;
  });
}

export async function deleteForm(userId: string, id: string) {
  const result = await getPool().query("DELETE FROM forms WHERE id = $1 AND user_id = $2", [id, userId]);
  return result.rowCount === 1;
}

// 저장한 값을 원래 양식에 넣은 파일
export async function downloadForm(
  userId: string,
  id: string,
  contact: Contact,
): Promise<ReceivedFile | null> {
  const found = await getPool().query<{ name: string; format: Editable; data: Buffer }>(
    "SELECT name, format, data FROM forms WHERE id = $1 AND user_id = $2 AND status = 'done'",
    [id, userId],
  );
  const form = found.rows[0];
  if (!form) return null;
  const fields = await getPool().query<{ slot: number; value: string; contact: ContactName | null }>(
    "SELECT slot, value, contact FROM form_fields WHERE form_id = $1 ORDER BY position",
    [id],
  );
  const filled = fields.rows.map((field) => ({
    slot: field.slot,
    value: field.contact ? contact[field.contact] : field.value,
  }));
  return { ...form, data: Buffer.from(fillTemplate(form.format, form.data, filled)) };
}

const contactOf = ({ source }: FormBlank) => CONTACT_NAMES.find((name) => name === source) ?? null;

type Filled = { blank: FormBlank; value: string; problem: string | null };
const MISSING = "자료가 없어 비워 두었습니다. 직접 써 주세요.";

async function runForm(id: string, runId: string) {
  try {
    const found = await getPool().query<
      { userId: string; format: Editable; data: Buffer; targetJob: string; company: string | null }
    >(
      `SELECT user_id AS "userId", format, data, target_job AS "targetJob", company
         FROM forms WHERE id = $1 AND run_id = $2`,
      [id, runId],
    );
    const form = found.rows[0];
    if (!form) return;
    const { userId, targetJob, company } = form;
    const target: Target = { userId, targetJob, company, language: "ko", posting: null };
    const [profile, activities, materials] = await Promise.all([
      getProfile(userId),
      listActivities(userId),
      loadMaterials(getPool(), userId),
    ]);
    const paragraphs = readTemplate(form.format, form.data);
    const blanks = await planForm(target, paragraphs, profile, materials);
    if (blanks.length === 0) {
      throw new FileError("양식에서 채울 칸을 찾지 못했습니다. 빈칸이 있는 지원서인지 확인해 주세요.");
    }

    // 1. 이미 아는 사실은 코드가 그대로 옮긴다.
    const known = new Map(activities.map((activity) => [`A${activity.id}`, activity]));
    const factOf = (blank: FormBlank): string => {
      const { source, ref, part } = blank;
      if (source === "target_job") return targetJob;
      if (source === "company") return company ?? "";
      if (source === "entry") return entryPart(profile, ref, part);
      const activity = source === "activity" && ref ? known.get(ref) : undefined;
      if (!activity) return "";
      if (part === "start") return activity.periodStart ?? "";
      if (part === "end") return activity.ongoing ? "현재" : (activity.periodEnd ?? "");
      return part === "period" ? formatPeriod(activity) : activity.title;
    };

    // 2. 글은 문서를 만들 때와 같은 방법으로 쓰고 검사한다.
    const groups = new Set(materials.map(({ group }) => group));
    const jobs = blanks.flatMap((blank): WriteJob[] => {
      if (blank.source !== "essay" && blank.source !== "summary") return [];
      const long = blank.source === "essay";
      return [
        {
          id: String(blank.slot),
          kind: long ? "essay" : "experience",
          title: blank.label,
          guide: blank.guide || blank.label,
          charLimit: Math.min(5000, Math.max(20, blank.charLimit ?? (long ? 700 : 120))),
          refs: blank.refs.filter((ref) => groups.has(ref)),
          focus: blank.guide,
        },
      ];
    });
    const drafts = new Map(
      (await writeDrafts(target, jobs, jobs, materials)).map((draft) => [draft.item.id, draft]),
    );

    const filled = blanks.map((blank): Filled => {
      if (blank.source !== "essay" && blank.source !== "summary") {
        if (contactOf(blank)) return { blank, value: "", problem: null };
        const value = factOf(blank);
        const unsure = value.includes("모름") ? "기간을 확인해 주세요." : null;
        return { blank, value, problem: value ? unsure : MISSING };
      }
      const draft = drafts.get(String(blank.slot));
      if (!draft) return { blank, value: "", problem: "글을 쓰지 못했습니다. 직접 써 주세요." };
      if (draft.sentences.length === 0) return { blank, value: "", problem: MISSING };
      const sentences = toCheckedSentences(draft, target);
      const problems = sentences.flatMap(({ text, problem }) => (problem ? [`“${text}” ${problem}`] : []));
      if (draft.tooLong) problems.push(draft.tooLong);
      if (company && /지원\s*(동기|이유)/.test(blank.label)) {
        problems.push("회사를 고른 이유가 충분한지 확인해 주세요.");
      }
      const value = getItemText({
        kind: draft.item.kind,
        content: null,
        sentences: sentences.map((sentence) => ({ ...sentence, sources: [] })),
      }).replace(/\n\n/g, "\n");
      return { blank, value, problem: problems.join("\n") || null };
    });

    await withTransaction(async (client) => {
      const current = await client.query(
        "UPDATE forms SET status = 'done', message = NULL WHERE id = $1 AND run_id = $2",
        [id, runId],
      );
      if (current.rowCount === 0) return;
      await client.query("DELETE FROM form_fields WHERE form_id = $1", [id]);
      for (const [position, { blank, value, problem }] of filled.entries()) {
        await client.query(
          `INSERT INTO form_fields (form_id, position, slot, label, value, char_limit, refs, problem, contact)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [id, position, blank.slot, blank.label.slice(0, 500), value, blank.charLimit, blank.refs, problem, contactOf(blank)],
        );
      }
    });
  } catch (error) {
    logError("양식 채우기 실패", error);
    await getPool()
      .query("UPDATE forms SET status = 'failed', message = $3 WHERE id = $1 AND run_id = $2", [
        id,
        runId,
        error instanceof FileError ? error.message : null,
      ])
      .catch((dbError) => logError("양식 실패를 기록하지 못함", dbError));
  }
}

function entryPart(profile: Profile, ref: string | null, part: FormBlank["part"]) {
  const entry = /^E\d+$/.test(ref ?? "") ? profile.entries[Number(ref?.slice(1)) - 1] : undefined;
  if (!entry) return "";
  if (part === "detail") return entry.detail;
  if (part === "period") return formatEntryPeriod(entry);
  if (part === "start") return entry.periodStart ?? "";
  if (part === "end") return entry.periodEnd ?? (entry.periodStart ? "현재" : "");
  return entry.title;
}
