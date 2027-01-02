// 날짜 계산. 모두 한국 시간이고, 날짜는 "2027-01-01" 모양의 글자로 다룬다.
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const toDateText = (time: number) => new Date(time).toISOString().slice(0, 10);
export const addDays = (date: string, days: number) => toDateText(Date.parse(date) + days * DAY);
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY);

// 달력의 날짜
export const calendarDay = (at: Date) => toDateText(at.getTime() + 9 * HOUR);
// 기록의 날짜. 오후 9시에 하루를 마감하므로 그 뒤의 기록은 다음 날이 된다.
export const recordDay = (at: Date) => toDateText(at.getTime() + 12 * HOUR);

export function isDate(text: unknown): text is string {
  return (
    typeof text === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(text) &&
    !Number.isNaN(Date.parse(text)) &&
    toDateText(Date.parse(text)) === text
  );
}
export const isMonth = (text: unknown): text is string =>
  typeof text === "string" && isDate(`${text}-01`);

export function addMonths(month: string, count: number) {
  const [year, number] = month.split("-").map(Number);
  return toDateText(Date.UTC(year, number - 1 + count, 1)).slice(0, 7);
}

const koreanDate = new Intl.DateTimeFormat("ko-KR", {
  month: "long",
  day: "numeric",
  weekday: "short",
  timeZone: "UTC",
});
export const formatDay = (date: string) => koreanDate.format(Date.parse(date));
export const formatMonth = (month: string) =>
  `${Number(month.slice(0, 4))}년 ${Number(month.slice(5))}월`;

// 달력에 그릴 칸. 일요일부터 시작하고, 앞의 빈칸은 null이다.
export function monthCells(month: string): (string | null)[] {
  const first = `${month}-01`;
  const length = daysBetween(first, `${addMonths(month, 1)}-01`);
  return [
    ...Array<null>(new Date(first).getUTCDay()).fill(null),
    ...Array.from({ length }, (_, i) => addDays(first, i)),
  ];
}

// ── 기록 요약의 기간 ─────────────────────────────────────────
export const PERIODS = { day: "일간", week: "주간", month: "월간" } as const;
export type PeriodKind = keyof typeof PERIODS;

export type Period = { from: Date; to: Date; label: string; previous: string; next: string };

const at = (date: string, hour: number) => new Date(`${date}T${String(hour).padStart(2, "0")}:00:00+09:00`);

// date가 들어 있는 기간을 구한다. 일간과 주간은 오후 9시, 월간은 자정이 경계다.
export function getPeriod(kind: PeriodKind, date: string): Period {
  if (kind === "month") {
    const month = date.slice(0, 7);
    return {
      from: at(`${month}-01`, 0),
      to: at(`${addMonths(month, 1)}-01`, 0),
      label: formatMonth(month),
      previous: `${addMonths(month, -1)}-01`,
      next: `${addMonths(month, 1)}-01`,
    };
  }
  // 주간은 일요일에 마감하므로 그 주의 마지막 날인 일요일을 찾는다.
  const end = kind === "day" ? date : addDays(date, (7 - new Date(date).getUTCDay()) % 7);
  const length = kind === "day" ? 1 : 7;
  return {
    from: at(addDays(end, -length), 21),
    to: at(end, 21),
    label: kind === "day" ? formatDay(end) : `${formatDay(addDays(end, -6))} ~ ${formatDay(end)}`,
    previous: addDays(end, -length),
    next: addDays(end, length),
  };
}

// 남은 날을 D-90, D-DAY, D+3처럼 쓴다.
export function formatDday(today: string, date: string) {
  const left = daysBetween(today, date);
  return left === 0 ? "D-DAY" : left > 0 ? `D-${left}` : `D+${-left}`;
}
