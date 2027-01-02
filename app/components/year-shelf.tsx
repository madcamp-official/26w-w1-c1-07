"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { isStill } from "@/lib/view-prefs";

// 책을 빼고 기다리는 해. 그해의 책장이 화면에 나오면 책을 꽂는 장면을 시작한다.
let refillYear: number | null = null;
const TAKE_OUT_TIME = 620; // 열두 권이 모두 빠지는 시간(book.css의 takeOut)

// href: 그해의 책장 주소
export type ShelfYear = { year: number; href: string };
type Props = { year: number; years: ShelfYear[]; children: ReactNode };

// 한 해의 책장. 해를 바꾸면 꽂혀 있던 열두 권이 빠지고 새해의 열두 권이 차례로 꽂힌다.
export function YearShelf({ year, years, children }: Props) {
  const router = useRouter();
  const [leavingTo, setLeavingTo] = useState<number | null>(null);
  const shelf = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // 지난 화면은 숨겨진 채 남으므로, 떠날 때 책이 꽂힌 상태로 되돌린다.
  useLayoutEffect(
    () => () => {
      clearTimeout(timer.current);
      setLeavingTo(null);
    },
    [],
  );
  useLayoutEffect(() => {
    if (refillYear !== year || !shelf.current) return;
    refillYear = null;
    setLeavingTo(null);
    shelf.current.dataset.refill = "";
  }, [year]);

  const moving = leavingTo !== null;
  const older = years.find((item) => item.year === year - 1);
  const newer = years.find((item) => item.year === year + 1);

  function go(next: ShelfYear | undefined) {
    if (!next || next.year === year || moving) return;
    if (isStill()) return router.push(next.href);
    router.prefetch(next.href);
    setLeavingTo(next.year);
    timer.current = setTimeout(() => {
      refillYear = next.year;
      router.push(next.href);
    }, TAKE_OUT_TIME);
  }

  return (
    <nav ref={shelf} className="month-shelf" aria-label="월별 일기장" data-out={moving || undefined}>
      <div className="year-tag">
        <button type="button" className="bare" aria-label="이전 해" disabled={!older || moving} onClick={() => go(older)}>
          ‹
        </button>
        <select
          aria-label="책장의 연도"
          value={leavingTo ?? year}
          disabled={moving}
          onChange={(event) => go(years.find((item) => item.year === Number(event.target.value)))}
        >
          {years.map((item) => (
            <option key={item.year} value={item.year}>
              {item.year}년
            </option>
          ))}
        </select>
        <button type="button" className="bare" aria-label="다음 해" disabled={!newer || moving} onClick={() => go(newer)}>
          ›
        </button>
      </div>
      <div className="shelf almanac">{children}</div>
    </nav>
  );
}
