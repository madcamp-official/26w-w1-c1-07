import "server-only";
import { getPool } from "@/lib/db";
import type { ApplicationInput, PlanKind } from "@/lib/plan-rules";

export type Plan = { id: string; kind: PlanKind; title: string; date: string; done: boolean };
export type Application = ApplicationInput & { id: string };

export async function listPlans(userId: string): Promise<Plan[]> {
  const result = await getPool().query<Plan>(
    `SELECT id, kind, title, date::text AS date, done FROM plans
      WHERE user_id = $1 ORDER BY date, id LIMIT 500`,
    [userId],
  );
  return result.rows;
}

export async function addPlan(userId: string, kind: PlanKind, title: string, date: string) {
  await getPool().query("INSERT INTO plans (user_id, kind, title, date) VALUES ($1, $2, $3, $4)", [
    userId,
    kind,
    title,
    date,
  ]);
}

export async function setPlanDone(userId: string, id: string, done: boolean) {
  const result = await getPool().query("UPDATE plans SET done = $3 WHERE id = $1 AND user_id = $2", [
    id,
    userId,
    done,
  ]);
  return result.rowCount === 1;
}

export async function deletePlan(userId: string, id: string) {
  const result = await getPool().query("DELETE FROM plans WHERE id = $1 AND user_id = $2", [id, userId]);
  return result.rowCount === 1;
}

export async function listApplications(userId: string): Promise<Application[]> {
  const result = await getPool().query<Application>(
    `SELECT id, title, organizer, url, deadline::text AS deadline, status, note FROM applications
      WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT 300`,
    [userId],
  );
  return result.rows;
}

const valuesOf = ({ title, organizer, url, deadline, status, note }: ApplicationInput) => [
  title,
  organizer,
  url,
  deadline,
  status,
  note,
];

export async function addApplication(userId: string, application: ApplicationInput) {
  await getPool().query(
    `INSERT INTO applications (user_id, title, organizer, url, deadline, status, note)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [userId, ...valuesOf(application)],
  );
}

export async function updateApplication(userId: string, id: string, application: ApplicationInput) {
  const result = await getPool().query(
    `UPDATE applications SET title = $3, organizer = $4, url = $5, deadline = $6, status = $7, note = $8
      WHERE id = $1 AND user_id = $2`,
    [id, userId, ...valuesOf(application)],
  );
  return result.rowCount === 1;
}

export async function deleteApplication(userId: string, id: string) {
  const result = await getPool().query("DELETE FROM applications WHERE id = $1 AND user_id = $2", [
    id,
    userId,
  ]);
  return result.rowCount === 1;
}
