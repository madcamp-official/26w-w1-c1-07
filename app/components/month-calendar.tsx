import type { ReactNode } from "react";
import { monthCells } from "@/lib/time-rules";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

// 달력의 틀. 날짜마다 무엇을 보여 줄지는 부르는 쪽에서 정한다.
export function MonthCalendar({ month, day }: { month: string; day: (date: string) => ReactNode }) {
  return (
    <div className="calendar">
      {WEEKDAYS.map((name) => (
        <span key={name} className="head">
          {name}
        </span>
      ))}
      {monthCells(month).map((date, i) => (date ? day(date) : <span key={`empty-${i}`} />))}
    </div>
  );
}
