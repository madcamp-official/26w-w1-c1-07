import "server-only";
import type { PoolClient } from "pg";
import { z } from "zod";
import { isPeriod } from "@/lib/activity-rules";
import { getPool, withTransaction } from "@/lib/db";
import { EMPTY_PROFILE, ENTRY_KIND_NAMES, type Profile } from "@/lib/profile-rules";

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((value) => !value.includes("\0"));
const period = z.string().refine(isPeriod, "날짜는 2026, 2026-03, 2026-03-02처럼 써 주세요.").nullable();

// 파일을 내려받을 때 브라우저가 함께 보내는 이름과 연락처. 파일에 넣기만 하고 저장하지 않는다.
export const ContactInput = z.object({
  name: text(50),
  email: text(200).refine(
    (value) => value === "" || z.email().safeParse(value).success,
    "이메일 주소를 확인해 주세요.",
  ),
  phone: text(30).refine((value) => /^[\d\s()+-]*$/.test(value), "전화번호를 확인해 주세요."),
  // 문서에 누를 수 있는 링크로 들어가므로 웹 주소만 받는다.
  link: text(300).refine(
    (value) => value === "" || /^https?:\/\/\S+$/.test(value),
    "링크는 https://로 시작하는 주소를 써 주세요.",
  ),
});

// 내 정보 화면에서 보내는 내용의 형식
export const ProfileInput = z.object({
  targetJob: text(100),
  entries: z
    .array(
      z
        .object({
          kind: z.enum(ENTRY_KIND_NAMES),
          title: text(100).min(1, "이름이 비어 있는 칸이 있습니다."),
          detail: text(300),
          periodStart: period,
          periodEnd: period,
        })
        .refine(
          ({ periodStart, periodEnd }) =>
            !periodStart ||
            !periodEnd ||
            periodStart.slice(0, periodEnd.length) <= periodEnd.slice(0, periodStart.length),
          "끝난 날짜가 시작한 날짜보다 빠릅니다.",
        ),
    )
    .max(50),
});

export async function getProfile(
  userId: string,
  db: PoolClient | ReturnType<typeof getPool> = getPool(),
): Promise<Profile> {
  const result = await db.query<Profile>(
    `SELECT p.target_job AS "targetJob",
            COALESCE((SELECT jsonb_agg(jsonb_build_object(
                               'kind', e.kind, 'title', e.title, 'detail', e.detail,
                               'periodStart', e.period_start, 'periodEnd', e.period_end)
                               ORDER BY e.position)
                        FROM profile_entries e WHERE e.user_id = p.user_id), '[]') AS entries
       FROM profiles p WHERE p.user_id = $1`,
    [userId],
  );
  return result.rows[0] ?? EMPTY_PROFILE;
}

// 화면의 내용 전체로 바꿔 저장한다. 처음이면 새로 만들고, 있으면 고친다.
export function saveProfile(userId: string, profile: Profile) {
  return withTransaction((client) => writeProfile(client, userId, profile));
}

// 파일에서 찾은 이력 가운데 없는 것만 더한다.
export async function mergeProfile(
  client: PoolClient,
  userId: string,
  found: Pick<Profile, "entries">,
) {
  const profile = await getProfile(userId, client);
  const keyOf = (entry: Profile["entries"][number]) =>
    [entry.kind, entry.title.replace(/\s/g, ""), entry.periodStart ?? ""].join("|");
  const known = new Set(profile.entries.map(keyOf));
  const entries = [...profile.entries, ...found.entries.filter((entry) => !known.has(keyOf(entry)))];
  await writeProfile(client, userId, {
    targetJob: profile.targetJob,
    entries: entries.slice(0, 50),
  });
}

async function writeProfile(client: PoolClient, userId: string, profile: Profile) {
  await client.query(
    `INSERT INTO profiles (user_id, target_job) VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE
       SET target_job = $2, updated_at = now()`,
    [userId, profile.targetJob],
  );
  await client.query("DELETE FROM profile_entries WHERE user_id = $1", [userId]);
  for (const [position, entry] of profile.entries.entries()) {
    await client.query(
      `INSERT INTO profile_entries
         (user_id, kind, position, title, detail, period_start, period_end)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        userId,
        entry.kind,
        position,
        entry.title,
        entry.detail,
        entry.periodStart,
        entry.periodEnd,
      ],
    );
  }
}
