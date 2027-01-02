import "server-only";
import type { PoolClient } from "pg";
import type { Trait } from "@/lib/tree-rules";
import { addDays, calendarDay, recordDay } from "@/lib/time-rules";

// 예시 계정의 친구와 그룹. 사람은 모두 지어냈다.
// 친구는 한 벌만 만들어 모든 예시 계정이 함께 쓰고, 그룹은 계정마다 따로 만들어 체험하는 사람끼리 만나지 않게 한다.
type Neighbor = {
  nickname: string; // 누구에게나 보이는 익명 이름
  alias?: string; // 예시 계정이 붙인 별칭
  trait: Trait; // 나무의 모양
  job: string;
  span: number; // 며칠 전에 일기를 시작했는지
  week: number; // 일주일에 며칠 쓰는지
  rest: number; // 마지막으로 쓴 뒤 며칠이 지났는지. 0이면 오늘 썼다.
};

// 앞의 24명은 친구이고, 나머지는 같은 그룹에서만 만난다.
const FRIENDS = 24;
const NEIGHBORS: Neighbor[] = [
  { nickname: "부지런한기록가", alias: "스터디 민서", trait: "문제 해결", job: "데이터 분석가", span: 340, week: 6, rest: 0 },
  { nickname: "다정한산책자", alias: "스터디 도윤", trait: "디지털·AI 활용", job: "데이터 엔지니어", span: 210, week: 5, rest: 0 },
  { nickname: "느긋한여행자", alias: "스터디 하린", trait: "자기주도성", job: "데이터 분석가", span: 120, week: 4, rest: 1 },
  { nickname: "단단한나무꾼", alias: "동아리 회장", trait: "협업·리더십", job: "서비스 기획자", span: 300, week: 5, rest: 0 },
  { nickname: "맑은관찰자", alias: "공모전 짝꿍", trait: "의사소통", job: "데이터 분석가", span: 180, week: 5, rest: 0 },
  { nickname: "포근한정원사", alias: "캡스톤 팀장", trait: "직무 적합성", job: "백엔드 개발자", span: 150, week: 6, rest: 2 },
  { nickname: "고요한이야기꾼", alias: "멘토링 신입생", trait: "자기주도성", job: "데이터 분석가", span: 32, week: 4, rest: 0 },
  { nickname: "배부른숲지기", alias: "인턴 동기", trait: "문제 해결", job: "마케터", span: 33, week: 5, rest: 0 },
  { nickname: "맑은이야기꾼", alias: "다음 총무", trait: "협업·리더십", job: "데이터 분석가", span: 20, week: 5, rest: 0 },
  { nickname: "느긋한기록가", alias: "초등학교 친구", trait: "의사소통", job: "간호사", span: 5, week: 7, rest: 1 },
  { nickname: "다정한정원사", alias: "해커톤 디자이너", trait: "의사소통", job: "UX 디자이너", span: 32, week: 4, rest: 4 },
  { nickname: "고요한나무꾼", alias: "교육봉사 짝", trait: "협업·리더십", job: "교사", span: 46, week: 3, rest: 8 },
  { nickname: "부지런한산책자", trait: "직무 적합성", job: "데이터 분석가", span: 260, week: 7, rest: 0 },
  { nickname: "단단한관찰자", trait: "디지털·AI 활용", job: "인공지능 개발자", span: 36, week: 5, rest: 0 },
  { nickname: "포근한기록가", trait: "문제 해결", job: "데이터 분석가", span: 27, week: 6, rest: 0 },
  { nickname: "맑은여행자", trait: "자기주도성", job: "콘텐츠 기획자", span: 24, week: 5, rest: 1 },
  { nickname: "배부른산책자", trait: "의사소통", job: "영업 관리", span: 16, week: 6, rest: 0 },
  { nickname: "느긋한숲지기", trait: "협업·리더십", job: "인사 담당자", span: 200, week: 4, rest: 17 },
  { nickname: "다정한관찰자", trait: "디지털·AI 활용", job: "데이터 분석가", span: 12, week: 7, rest: 0 },
  { nickname: "고요한여행자", trait: "문제 해결", job: "연구원", span: 15, week: 5, rest: 0 },
  { nickname: "단단한정원사", trait: "직무 적합성", job: "회계사", span: 33, week: 5, rest: 3 },
  { nickname: "부지런한숲지기", trait: "자기주도성", job: "프론트엔드 개발자", span: 22, week: 6, rest: 0 },
  { nickname: "포근한나무꾼", trait: "의사소통", job: "상담사", span: 3, week: 7, rest: 0 },
  { nickname: "맑은산책자", trait: "문제 해결", job: "데이터 분석가", span: 1, week: 7, rest: 0 },
  { nickname: "느긋한관찰자", trait: "협업·리더십", job: "서비스 기획자", span: 110, week: 5, rest: 0 },
  { nickname: "배부른기록가", trait: "디지털·AI 활용", job: "데이터 분석가", span: 70, week: 4, rest: 1 },
  { nickname: "다정한숲지기", trait: "자기주도성", job: "데이터 분석가", span: 38, week: 6, rest: 0 },
  { nickname: "고요한정원사", trait: "직무 적합성", job: "마케터", span: 140, week: 6, rest: 0 },
  { nickname: "단단한이야기꾼", trait: "의사소통", job: "기자", span: 28, week: 5, rest: 5 },
  { nickname: "포근한여행자", trait: "문제 해결", job: "품질 관리", span: 95, week: 5, rest: 0 },
];

// members는 NEIGHBORS의 순서이다. mine이면 예시 계정이 만든 그룹이라 그룹 코드가 보인다.
const GROUPS = [
  {
    name: "데이터 분석 동아리",
    mine: false,
    members: [3, 0, 1, 2, 4, 6, 8, 12, 13, 24, 25, 26],
    goals: [
      { title: "겨울방학 동안 기록 50일 채우기", date: "2027-02-28" },
      { title: "신입 부원 모집 준비하기", date: "2027-03-02" },
    ],
  },
  {
    name: "SQL 스터디",
    mine: true,
    members: [0, 1, 2],
    goals: [{ title: "각자 SQL 문제 50개 풀기", date: "2027-01-31" }],
  },
  {
    name: "취업 준비 기록 모임",
    mine: false,
    members: [14, 5, 7, 12, 19, 21, 27, 28, 29],
    goals: [
      { title: "이력서 서로 읽어 주기", date: "2027-01-09" },
      { title: "모의 면접 한 번씩 하기", date: "2027-01-13" },
      { title: "매일 한 줄이라도 쓰기", date: null },
    ],
  },
];

// 최근에 받은 응원. ago는 며칠 전인지이다.
const CHEERS = [
  { from: 0, kind: "water", ago: 0 },
  { from: 4, kind: "fertilizer", ago: 0 },
  { from: 3, kind: "water", ago: 1 },
  { from: 6, kind: "water", ago: 2 },
  { from: 12, kind: "fertilizer", ago: 3 },
  { from: 7, kind: "water", ago: 5 },
];

// 새로 만드는 친구 코드에는 O와 0을 쓰지 않으므로, 이 코드는 실제 사용자와 겹치지 않는다.
const codeOf = (index: number) => `DEMO${String(index + 1).padStart(4, "0")}`;
const CODES = NEIGHBORS.map((_, index) => codeOf(index));

// 예시 계정이 떠나 가상 친구만 남은 그룹을 지운다.
export const DELETE_DEMO_GROUPS = `DELETE FROM groups g WHERE NOT EXISTS (
  SELECT 1 FROM group_members m JOIN users u ON u.id = m.user_id
   WHERE m.group_id = g.id AND u.friend_code NOT LIKE 'DEMO%')`;

// 일기를 쓴 날. 시작한 뒤 8일은 매일 쓰고, 그 뒤로는 일주일에 week일씩 쓴다.
function writtenDays({ span, week, rest }: Neighbor, today: string) {
  const days: string[] = [];
  for (let ago = span; ago >= rest; ago -= 1) {
    if (ago === rest || span - ago < 8 || (ago * 3) % 7 < week) days.push(addDays(today, -ago));
  }
  return days;
}

// 가상 친구를 준비하고 번호를 순서대로 돌려준다. 하루에 한 번, 기록을 오늘에 맞춰 다시 만들어 나무가 시들지 않게 한다.
async function prepareNeighbors(client: PoolClient): Promise<string[]> {
  const today = recordDay(new Date());
  // 여러 사람이 동시에 시작해도 한 번만 만든다.
  await client.query("SELECT pg_advisory_xact_lock(hashtext('demo-neighbors'))");
  const find = async () =>
    (
      await client.query<{ id: string; fresh: boolean }>(
        `SELECT id, EXISTS (SELECT 1 FROM record_days WHERE user_id = users.id AND day = $2) AS fresh
           FROM users WHERE friend_code = ANY($1) ORDER BY friend_code`,
        [CODES, today],
      )
    ).rows;
  const ready = await find();
  if (ready.length === NEIGHBORS.length && ready[0].fresh) return ready.map(({ id }) => id);

  // 약관에 동의한 시각이 없어, 떠난 게스트를 지울 때 함께 지워지지 않는다.
  await client.query(
    `INSERT INTO users (nickname, friend_code) SELECT * FROM unnest($1::text[], $2::text[])
     ON CONFLICT (friend_code) DO UPDATE SET nickname = EXCLUDED.nickname`,
    [NEIGHBORS.map(({ nickname }) => nickname), CODES],
  );
  const ids = (await find()).map(({ id }) => id);
  for (const table of ["activities", "diaries", "record_days", "profiles"]) {
    await client.query(`DELETE FROM ${table} WHERE user_id = ANY($1)`, [ids]);
  }

  const days = NEIGHBORS.flatMap((neighbor, index) =>
    writtenDays(neighbor, today).map((day) => ({ id: ids[index], day })),
  );
  const dayValues = [days.map(({ id }) => id), days.map(({ day }) => day)];
  await client.query(
    "INSERT INTO record_days (user_id, day) SELECT * FROM unnest($1::bigint[], $2::date[])",
    dayValues,
  );
  // 오늘 기록했는지는 일기로 확인한다. 하루는 전날 오후 9시에 시작하므로 그 직후에 쓴 것으로 둔다.
  await client.query(
    `INSERT INTO diaries (user_id, content, created_at, updated_at)
     SELECT id, '예시 친구의 일기', at, at
       FROM unnest($1::bigint[], $2::date[]) AS d(id, day),
            LATERAL (SELECT (day - 1 + time '21:00') AT TIME ZONE 'Asia/Seoul' AS at) AS t`,
    dayValues,
  );
  await client.query(
    "INSERT INTO profiles (user_id, target_job) SELECT * FROM unnest($1::bigint[], $2::text[])",
    [ids, NEIGHBORS.map(({ job }) => job)],
  );
  // 나무의 모양과 비슷한 정도를 정하는 활동
  await client.query(
    `INSERT INTO activities (user_id, title, category, traits, job_fit, job_fit_for)
     SELECT id, '예시 활동', category, CASE WHEN fits THEN '{}' ELSE ARRAY[trait] END, fits, job
       FROM unnest($1::bigint[], $2::text[], $3::text[]) AS n(id, trait, job),
            unnest(ARRAY['프로젝트', '동아리·학회']) AS category,
            LATERAL (SELECT trait = '직무 적합성' AS fits) AS f`,
    [ids, NEIGHBORS.map(({ trait }) => trait), NEIGHBORS.map(({ job }) => job)],
  );
  return ids;
}

export async function seedNeighbors(client: PoolClient, userId: string) {
  const ids = await prepareNeighbors(client);
  const friends = ids.slice(0, FRIENDS);
  await client.query("UPDATE users SET tree_count = $2 WHERE id = $1", [userId, FRIENDS]);
  await client.query(
    `INSERT INTO friends (user_id, friend_id, created_at)
     SELECT $1, id, now() - interval '1 day' + n * interval '1 minute'
       FROM unnest($2::bigint[]) WITH ORDINALITY AS f(id, n)`,
    [userId, friends],
  );
  const named = NEIGHBORS.flatMap(({ alias }, index) => (alias ? [{ id: ids[index], alias }] : []));
  await client.query(
    "INSERT INTO tree_aliases (user_id, target_id, alias) SELECT $1, * FROM unnest($2::bigint[], $3::text[])",
    [userId, named.map(({ id }) => id), named.map(({ alias }) => alias)],
  );
  for (const { name, mine, members, goals } of GROUPS) {
    const group = await client.query<{ id: string }>("INSERT INTO groups (name) VALUES ($1) RETURNING id", [name]);
    const people = members.map((index) => ids[index]);
    // 가장 먼저 들어온 사람이 그룹의 주인이다.
    await client.query(
      `INSERT INTO group_members (group_id, user_id, joined_at)
       SELECT $1, id, now() - interval '1 day' + n * interval '1 minute'
         FROM unnest($2::bigint[]) WITH ORDINALITY AS m(id, n)`,
      [group.rows[0].id, mine ? [userId, ...people] : [...people, userId]],
    );
    await client.query(
      "INSERT INTO group_goals (group_id, title, target_date) SELECT $1, * FROM unnest($2::text[], $3::date[])",
      [group.rows[0].id, goals.map(({ title }) => title), goals.map(({ date }) => date)],
    );
  }
  const today = calendarDay(new Date());
  await client.query(
    `INSERT INTO cheers (from_id, to_id, kind, day, created_at)
     SELECT id, $1, kind, day, now() - ago * interval '1 day'
       FROM unnest($2::bigint[], $3::text[], $4::date[], $5::int[]) AS c(id, kind, day, ago)`,
    [
      userId,
      CHEERS.map(({ from }) => ids[from]),
      CHEERS.map(({ kind }) => kind),
      CHEERS.map(({ ago }) => addDays(today, -ago)),
      CHEERS.map(({ ago }) => ago),
    ],
  );
}
