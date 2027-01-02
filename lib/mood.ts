"use client";

import { useSyncExternalStore } from "react";

// 지금의 계절과 시간대. 사용자가 고르지 않고 날짜와 시각에서 정한다.
export type Mood = { season: 0 | 1 | 2 | 3; light: 0 | 1 | 2 };

// 달마다 해가 뜨고 지는 시각(서울의 대략적인 값)
const SUNRISE = [7.7, 7.3, 6.7, 5.9, 5.4, 5.2, 5.4, 5.8, 6.2, 6.6, 7.1, 7.6];
const SUNSET = [17.5, 18, 18.5, 19, 19.5, 19.9, 19.8, 19.3, 18.5, 17.8, 17.3, 17.2];

export function moodAt(at: Date): Mood {
  const month = at.getMonth();
  const hour = at.getHours() + at.getMinutes() / 60;
  // 3~5월 봄, 6~8월 여름, 9~11월 가을, 12~2월 겨울
  const season = (Math.floor((month + 10) / 3) % 4) as Mood["season"];
  if (hour < SUNRISE[month] || hour >= SUNSET[month] + 0.5) return { season, light: 2 };
  return { season, light: hour >= SUNSET[month] - 1 ? 1 : 0 };
}

let current: Mood | null = null;
function read() {
  const now = moodAt(new Date());
  // 바뀌지 않았으면 같은 값을 돌려줘 화면을 다시 그리지 않는다.
  if (current?.season !== now.season || current.light !== now.light) current = now;
  return current;
}
function subscribe(listener: () => void) {
  const timer = setInterval(listener, 60_000);
  return () => clearInterval(timer);
}

// 서버가 먼저 그린 화면에서는 null이다.
export const useMood = () => useSyncExternalStore<Mood | null>(subscribe, read, () => null);
