import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AnalysisPanel } from "@/app/components/analysis-panel";
import { Attachments } from "@/app/components/attachments";
import { DiaryItem } from "@/app/components/diary-item";
import { DiaryNotes } from "@/app/components/diary-notes";
import { DiaryWriter } from "@/app/components/diary-writer";
import { MonthCalendar } from "@/app/components/month-calendar";
import { OpenBook } from "@/app/components/open-book";
import { YearShelf, type ShelfYear } from "@/app/components/year-shelf";
import { listAnalyses } from "@/lib/analysis";
import { MAX_ATTACHMENTS, listAttachments } from "@/lib/attachments";
import { getCurrentUserId } from "@/lib/current-user";
import { listDiariesIn, listMonths, type Diary } from "@/lib/diaries";
import { formatDateTime } from "@/lib/format";
import { calendarDay, formatDay, formatMonth, getPeriod, isMonth } from "@/lib/time-rules";

const bookOf = (month: string, diary?: string) =>
  `/diaries?month=${month}${diary ? `&diary=${diary}` : ""}`;

// 고를 수 있는 해. 적어도 지난 9년까지는 일기가 없어도 넘겨 볼 수 있다.
const PAST_YEARS = 9;

function listYears(counts: Map<string, number>, month: string, thisMonth: string): ShelfYear[] {
  const written = [...counts.keys()].sort();
  const thisYear = Number(thisMonth.slice(0, 4));
  const first = Math.min(thisYear - PAST_YEARS, Number((written[0] ?? thisMonth).slice(0, 4)), Number(month.slice(0, 4)));
  return Array.from({ length: thisYear - first + 1 }, (_, index) => {
    const year = thisYear - index;
    const months = written.filter((item) => item.startsWith(`${year}-`));
    // 그해에 마지막으로 쓴 달을, 쓴 적이 없으면 지금 보던 달을 편다.
    const same = `${year}-${month.slice(5)}`;
    const open = months.at(-1) ?? (same > thisMonth ? thisMonth : same);
    return { year, href: bookOf(open) };
  });
}

// 한 줄에 꽂힌 열두 달의 책
function Shelf({ month, today, counts, saved }: {
  month: string;
  today: string;
  counts: Map<string, number>;
  saved: string | null;
}) {
  const year = month.slice(0, 4);
  const thisMonth = today.slice(0, 7);
  return (
    <YearShelf year={Number(year)} years={listYears(counts, month, thisMonth)}>
      <div className="rail">
        {Array.from({ length: 12 }, (_, index) => {
          const item = `${year}-${String(index + 1).padStart(2, "0")}`;
          const count = counts.get(item) ?? 0;
          const order = { "--order": index } as React.CSSProperties;
          const inside = (
            <>
              <strong>{index + 1}월</strong>
              <span>{count > 0 ? `${count}편` : ""}</span>
            </>
          );
          // 아직 오지 않은 달은 꽂혀 있기만 하고 펼칠 수 없다.
          if (item > thisMonth) {
            return (
              <span key={item} className="volume" style={order} data-month={index + 1} data-empty aria-hidden>
                {inside}
              </span>
            );
          }
          const arrived = saved !== null && item === month;
          return (
            <Link
              key={arrived ? `${item}-${saved}` : item}
              className="volume"
              style={order}
              data-month={index + 1}
              data-empty={count === 0 || undefined}
              data-saved={arrived || undefined}
              href={bookOf(item)}
              aria-current={item === month ? "true" : undefined}
              aria-label={`${formatMonth(item)} 일기 ${count}편`}
            >
              {inside}
            </Link>
          );
        })}
      </div>
    </YearShelf>
  );
}

// 왼쪽 페이지의 달력. 일기를 쓴 날을 누르면 그날의 일기가 오른쪽 페이지에 나온다.
function MonthPage({ diaries, month, today, day }: {
  diaries: Diary[];
  month: string;
  today: string;
  day?: string;
}) {
  // 하루에 여러 편이면 그날 마지막에 쓴 것을 편다.
  const lastOf = new Map(diaries.map(({ id, createdAt }) => [calendarDay(createdAt), id]));
  return (
    <section className="month-page">
      <h2>{formatMonth(month)}</h2>
      <MonthCalendar
        month={month}
        day={(date) => {
          const number = Number(date.slice(8));
          const id = lastOf.get(date);
          const className = date === today ? "today" : undefined;
          return id ? (
            <Link
              key={date}
              className={className}
              href={bookOf(month, id)}
              scroll={false}
              aria-label={`${formatDay(date)} 일기 보기`}
              aria-current={date === day ? "date" : undefined}
            >
              {number}
            </Link>
          ) : (
            <span key={date} className={className}>
              {number}
            </span>
          );
        }}
      />
      {diaries.length > 0 && <p>일기 {diaries.length}편 · 색칠된 날짜를 누르면 그날의 일기가 펼쳐집니다.</p>}
    </section>
  );
}

async function DiaryBook({ diaries, diary, month, today }: {
  diaries: Diary[];
  diary: Diary;
  month: string;
  today: string;
}) {
  const [analyses, files] = await Promise.all([listAnalyses([diary.id]), listAttachments([diary.id])]);
  const analysis = analyses.get(diary.id) ?? null;
  const index = diaries.indexOf(diary);
  const day = calendarDay(diary.createdAt);
  return (
    <OpenBook
      key={month}
      month={Number(month.slice(5))}
      label={`${formatDay(day)} 일기`}
      left={<MonthPage diaries={diaries} month={month} today={today} day={day} />}
      rightKey={diary.id}
      right={
        <>
          <div className="between book-date">
            {index > 0 ? (
              <Link href={bookOf(month, diaries[index - 1].id)} scroll={false}>
                ‹ 이전
              </Link>
            ) : (
              <span />
            )}
            <h2>{formatDay(day)}</h2>
            {index < diaries.length - 1 ? (
              <Link href={bookOf(month, diaries[index + 1].id)} scroll={false}>
                다음 ›
              </Link>
            ) : (
              <span />
            )}
          </div>
          <ul className="diary-list">
            <DiaryItem
              id={diary.id}
              content={diary.content}
              writtenAt={formatDateTime(diary.createdAt)}
              edited={diary.updatedAt.getTime() > diary.createdAt.getTime()}
              analysis={analysis}
              showAnalysis={false}
            />
          </ul>
          {day === today && (
            <p>
              <Link href="/diaries?write=1">오늘 일기 더 쓰기</Link>
            </p>
          )}
          <div className="notes">
            <section className="found">
              <h2>이 일기에서 찾은 활동</h2>
              <AnalysisPanel diaryId={diary.id} analysis={analysis} />
            </section>
            <Attachments diaryId={diary.id} files={files.get(diary.id) ?? []} max={MAX_ATTACHMENTS} />
          </div>
        </>
      }
    />
  );
}

async function Library({ searchParams }: Pick<PageProps<"/diaries">, "searchParams">) {
  await connection();
  const asked = await searchParams;
  const today = calendarDay(new Date());
  const thisMonth = today.slice(0, 7);
  const chosen = isMonth(asked.month) && asked.month <= thisMonth ? asked.month : null;
  const month = chosen ?? thisMonth;
  const { from, to } = getPeriod("month", `${month}-01`);
  const userId = await getCurrentUserId();
  const [months, diaries] = await Promise.all([listMonths(userId), listDiariesIn(userId, from, to)]);

  // 고른 일기가 없으면 그 달의 마지막 일기를, 달도 고르지 않았으면 오늘의 마지막 일기를 편다.
  const wanted = asked.saved ?? asked.diary;
  const candidates = chosen ? diaries : diaries.filter(({ createdAt }) => calendarDay(createdAt) === today);
  const diary =
    asked.write !== undefined ? undefined : (diaries.find(({ id }) => id === wanted) ?? candidates.at(-1));
  const saved = diary && diary.id === asked.saved ? diary.id : null;

  return (
    <div className="library-room" data-saved={saved ? "" : undefined}>
      <div className="library-wall" aria-hidden />
      <Shelf
        month={month}
        today={today}
        counts={new Map(months.map((item) => [item.month, item.count]))}
        saved={saved}
      />
      <div className="library-desk" style={{ "--month": Number(month.slice(5)) } as React.CSSProperties}>
        {diary ? (
          <DiaryBook key={saved ?? "book"} diaries={diaries} diary={diary} month={month} today={today} />
        ) : month === thisMonth ? (
          // 오늘 쓴 일기가 없으면 바로 쓸 수 있게 한다.
          <DiaryWriter
            month={Number(month.slice(5))}
            notes={
              <>
                <MonthPage diaries={diaries} month={month} today={today} />
                <Suspense fallback={<p>메모를 붙이는 중...</p>}>
                  <DiaryNotes />
                </Suspense>
              </>
            }
          />
        ) : (
          <OpenBook
            key={month}
            month={Number(month.slice(5))}
            label={`${formatMonth(month)} 일기장`}
            left={<MonthPage diaries={diaries} month={month} today={today} />}
            right={<p>이달에 쓴 일기가 없습니다.</p>}
          />
        )}
      </div>
    </div>
  );
}

export default function LibraryPage({ searchParams }: PageProps<"/diaries">) {
  return (
    <main className="library arrive">
      <h1 className="unseen">책장</h1>
      <Suspense fallback={<p className="library-wait">책장을 불러오는 중...</p>}>
        <Library searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
