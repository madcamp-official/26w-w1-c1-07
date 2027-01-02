import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { MonthCalendar } from "@/app/components/month-calendar";
import { PlanForm, PlanItem } from "@/app/components/plan-tools";
import { getCurrentUserId } from "@/lib/current-user";
import { listApplications, listPlans } from "@/lib/plans";
import {
  addMonths,
  calendarDay,
  formatDay,
  formatDday,
  formatMonth,
  isDate,
  isMonth,
} from "@/lib/time-rules";

type Props = { searchParams: PageProps<"/plans">["searchParams"] };

async function Plans({ searchParams }: Props) {
  await connection();
  const query = await searchParams;
  const userId = await getCurrentUserId();
  const [plans, applications] = await Promise.all([listPlans(userId), listApplications(userId)]);
  const today = calendarDay(new Date());
  const day = isDate(query.day) ? query.day : null;
  const month = isMonth(query.month) ? query.month : (day ?? today).slice(0, 7);
  // 지원할 활동의 마감일도 달력에 함께 보여 준다.
  const deadlines = applications.flatMap(({ id, title, deadline, status }) =>
    deadline && status === "interested" ? [{ id, title: `${title} 마감`, date: deadline }] : [],
  );
  const marked = new Set([...plans, ...deadlines].map(({ date }) => date));
  const shown = (date: string) => (day ? date === day : date >= today);
  const coming = plans.filter(({ date, done }) => shown(date) && (day || !done));
  const past = day ? [] : plans.filter(({ date, done }) => date < today || done).reverse().slice(0, 20);
  const item = (plan: (typeof plans)[number]) => (
    <PlanItem
      key={plan.id}
      {...plan}
      day={formatDay(plan.date)}
      dday={formatDday(today, plan.date)}
    />
  );

  return (
    <>
      <div className="between">
        <Link href={`/plans?month=${addMonths(month, -1)}`}>이전 달</Link>
        <h2>{formatMonth(month)}</h2>
        <Link href={`/plans?month=${addMonths(month, 1)}`}>다음 달</Link>
      </div>
      <MonthCalendar
        month={month}
        day={(date) =>
          marked.has(date) || date === day ? (
            <Link
              key={date}
              href={`/plans?day=${date}`}
              aria-label={`${formatDay(date)} 계획 보기`}
              aria-current={date === day ? "date" : undefined}
            >
              {Number(date.slice(8))}
            </Link>
          ) : (
            <span key={date} className={date === today ? "today" : undefined}>
              {Number(date.slice(8))}
            </span>
          )
        }
      />
      <PlanForm key={day} defaultDate={day ?? today} />
      <div className="between">
        <h2>{day ? formatDay(day) : "다가오는 계획"}</h2>
        {day && <Link href={`/plans?month=${month}`}>모두 보기</Link>}
      </div>
      <ul className="diary-list">
        {coming.map(item)}
        {deadlines
          .filter(({ date }) => shown(date))
          .sort((a, b) => a.date.localeCompare(b.date))
          .map(({ id, title, date }) => (
            <li key={`deadline-${id}`}>
              <strong>{formatDday(today, date)}</strong> <Link href="/plans/activities">{title}</Link>{" "}
              <span className="hints">{formatDay(date)}</span>
            </li>
          ))}
      </ul>
      {coming.length === 0 && !deadlines.some(({ date }) => shown(date)) && <p>등록한 계획이 없습니다.</p>}
      {past.length > 0 && (
        <details>
          <summary>지난 계획과 이룬 목표</summary>
          <ul className="diary-list">{past.map(item)}</ul>
        </details>
      )}
    </>
  );
}

export default function PlansPage({ searchParams }: PageProps<"/plans">) {
  return (
    <main>
      <h1>계획</h1>
      <p>
        <Link href="/plans/activities">활동 추천받기, 지원 관리</Link>
      </p>
      <Suspense fallback={<p>계획을 불러오는 중...</p>}>
        <Plans searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
