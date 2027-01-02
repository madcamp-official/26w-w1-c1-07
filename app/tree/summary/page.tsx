import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUserId } from "@/lib/current-user";
import { formatDateTime } from "@/lib/format";
import { getSummary } from "@/lib/summary";
import {
  PERIODS,
  calendarDay,
  getPeriod,
  isDate,
  recordDay,
  type PeriodKind,
} from "@/lib/time-rules";

type Props = { searchParams: PageProps<"/tree/summary">["searchParams"] };

async function SummaryView({ searchParams }: Props) {
  await connection();
  const query = await searchParams;
  const kind: PeriodKind = query.kind === "week" || query.kind === "month" ? query.kind : "day";
  const now = new Date();
  const today = kind === "month" ? calendarDay(now) : recordDay(now);
  const date = isDate(query.date) && query.date <= today ? query.date : today;
  const period = getPeriod(kind, date);
  const { diaries, activities } = await getSummary(await getCurrentUserId(), period);
  const skills = [...new Set(activities.flatMap((activity) => activity.skills))];
  const href = (nextKind: string, nextDate?: string) =>
    `/tree/summary?kind=${nextKind}${nextDate ? `&date=${nextDate}` : ""}`;

  return (
    <>
      <nav className="tabs" aria-label="요약 기간">
        {Object.entries(PERIODS).map(([name, label]) => (
          <Link key={name} href={href(name)} aria-current={name === kind ? "page" : undefined}>
            {label}
          </Link>
        ))}
      </nav>
      <div className="between">
        <Link href={href(kind, period.previous)}>이전</Link>
        <h2>{period.label}</h2>
        {period.to <= now ? <Link href={href(kind, period.next)}>다음</Link> : <span />}
      </div>
      <p className="hints">
        {kind === "day" && "전날 오후 9시부터 오늘 오후 9시까지의 기록입니다."}
        {kind === "week" && "지난주 일요일 오후 9시부터 이번 주 일요일 오후 9시까지의 기록입니다."}
        {kind === "month" && "1일부터 말일까지의 기록입니다."}
      </p>
      <p className="card">
        일기 {diaries.length}편, 활동 {activities.length}개
        {skills.length > 0 && `. 사용한 기술은 ${skills.join(", ")}입니다.`}
      </p>
      <h2>활동</h2>
      {activities.length === 0 && <p>이 기간에 모은 활동이 없습니다.</p>}
      <ul className="diary-list">
        {activities.map(({ id, title }) => (
          <li key={id}>
            <Link href={`/activities/${id}`}>{title}</Link>
          </li>
        ))}
      </ul>
      <h2>일기</h2>
      {diaries.length === 0 && <p>이 기간에 쓴 일기가 없습니다.</p>}
      <ul className="diary-list">
        {diaries.map(({ id, content, createdAt }) => (
          <li key={id}>
            <p className="written-at">{formatDateTime(createdAt)}</p>
            <p>
              <Link href={`/diary/${id}`}>
                {content.length > 80 ? `${content.slice(0, 80)}...` : content}
              </Link>
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function SummaryPage({ searchParams }: PageProps<"/tree/summary">) {
  return (
    <main>
      <h1>기록 요약</h1>
      <Suspense fallback={<p>요약을 불러오는 중...</p>}>
        <SummaryView searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
