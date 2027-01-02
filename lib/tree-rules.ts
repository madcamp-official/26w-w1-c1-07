import { TRAITS } from "@/lib/activity-rules";
import { addDays, daysBetween } from "@/lib/time-rules";

// 나무가 자라는 규칙. 규칙을 바꾸려면 이 파일만 고친다.
const GROWTH = 2; // 일기를 쓴 날
const SHORT_REST = { days: 3, loss: 1 };
const LONG_REST = { days: 15, loss: 3 };

// start: 시작 길이이자 줄어들지 않는 최소 길이, days: 일기를 쓴 누적 일수, streak: 한 번이라도 이어서 써야 하는 일수
// test: 테스트 기준(TREE_TEST_MODE=1)에서 쓰는 일기의 수. 하루에 여러 편을 써도 모두 세고, 연속 기록은 보지 않는다.
export const STAGES = [
  { name: "씨앗", start: 0, days: 0, streak: 0, test: 0 },
  { name: "새싹", start: 5, days: 3, streak: 0, test: 3 },
  { name: "묘목", start: 20, days: 10, streak: 0, test: 5 },
  { name: "나무", start: 42, days: 21, streak: 0, test: 7 },
  { name: "거목", start: 60, days: 30, streak: 7, test: 10 },
] as const;
export const SHAPE_STAGE = 2; // 묘목부터 특성에 따라 모양이 달라진다.

export type Growth = {
  length: number;
  stage: number;
  writtenDays: number;
  restDays: number;
  bestStreak: number; // 가장 길게 이어서 쓴 일수
  testCount: number | null; // 테스트 기준일 때만 일기의 수
};

// 일기를 쓴 날짜들로 지금 나무를 계산한다. 결과를 저장하지 않으므로 규칙을 바꾸면 바로 반영된다.
export function growTree(days: string[], today: string, testCount: number | null = null): Growth {
  const written = new Set(days.filter((day) => day <= today));
  const first = [...written].sort()[0];
  const state: Growth = { length: 0, stage: 0, writtenDays: 0, restDays: 0, bestStreak: 0, testCount };
  if (!first) return state;

  let streak = 0;
  for (let i = 0; i <= daysBetween(first, today); i += 1) {
    const day = addDays(first, i);
    if (written.has(day)) {
      state.length += GROWTH;
      state.writtenDays += 1;
      state.restDays = 0;
      streak += 1;
      state.bestStreak = Math.max(state.bestStreak, streak);
    } else if (day !== today) {
      // 오늘은 아직 끝나지 않았으므로 쉰 날로 세지 않는다.
      streak = 0;
      state.restDays += 1;
      const loss =
        state.restDays >= LONG_REST.days
          ? LONG_REST.loss
          : state.restDays >= SHORT_REST.days
            ? SHORT_REST.loss
            : 0;
      state.length = Math.max(STAGES[state.stage].start, state.length - loss);
    }
    let next = STAGES[state.stage + 1];
    while (next && state.writtenDays >= next.days && state.bestStreak >= next.streak) {
      state.stage += 1;
      // 쉬어서 짧아졌더라도 단계가 오르면 그 단계의 시작 길이가 된다.
      state.length = Math.max(state.length, next.start);
      next = STAGES[state.stage + 1];
    }
  }
  return testCount === null ? state : { ...state, ...growByCount(testCount) };
}

// 테스트 기준: 일기를 한 편 쓸 때마다 다음 단계의 시작 길이를 향해 고르게 자란다.
function growByCount(count: number) {
  const stage = STAGES.findLastIndex(({ test }) => count >= test);
  const { start, test } = STAGES[stage];
  const next = STAGES[stage + 1];
  const step = next ? (next.start - start) / (next.test - test) : GROWTH;
  return { stage, length: Math.floor(start + (count - test) * step) };
}

// 다음 단계까지 남은 양. 마지막 단계면 null이다.
export function getNextStage({ stage, writtenDays, bestStreak, testCount }: Growth) {
  const next = STAGES[stage + 1];
  if (!next) return null;
  const now = STAGES[stage];
  if (testCount !== null) {
    const progress = (testCount - now.test) / (next.test - now.test);
    return { name: next.name, left: next.test - testCount, streak: 0, progress };
  }
  const needsStreak = bestStreak < next.streak;
  const progress = Math.min(
    1,
    (writtenDays - now.days) / (next.days - now.days),
    needsStreak ? bestStreak / next.streak : 1,
  );
  return {
    name: next.name,
    left: Math.max(0, next.days - writtenDays),
    streak: needsStreak ? next.streak : 0,
    progress,
  };
}

// 쉰 날이 길수록 나무가 시든다. 0 싱싱함, 1 조금 시듦, 2 많이 시듦, 3 잎이 거의 떨어짐
export const witherOf = (restDays: number) =>
  restDays >= LONG_REST.days ? 3 : restDays >= 7 ? 2 : restDays >= SHORT_REST.days ? 1 : 0;

// 길이(cm)를 그림에서의 키로 바꾼다. 100cm까지는 비례해 서로 바로 비교할 수 있고, 그 뒤로는 조금씩만 커진다.
export const heightOf = (length: number) =>
  length <= 100 ? 0.3 + length * 0.034 : 3.7 + Math.log(length / 100) * 1.2;

// 나무로 다가갔을 때의 배율. 작은 나무일수록 더 가까이 가서, 늘 화면을 채우게 한다.
export const nearOf = (length: number) => Math.min(3, Math.max(1.3, 6 / (heightOf(length) + 0.95)));

export type Trait = (typeof TRAITS)[number];
// 특성마다 나무가 자라는 모양
export const SHAPES: Record<Trait, string> = {
  "직무 적합성": "곧고 뾰족하게 자란 나무",
  "문제 해결": "가지가 여러 갈래로 뻗은 나무",
  의사소통: "옆으로 넓게 퍼진 나무",
  "협업·리더십": "위쪽으로 뻗은 나무",
  자기주도성: "한 줄기로 둥글게 자란 나무",
  "디지털·AI 활용": "층층이 쌓인 나무",
};

// 활동이 쌓이면 고를 수 있는 장식. 나에게만 보인다.
export const DECORATIONS = [
  { id: "ribbon", name: "리본", activities: 1 },
  { id: "bird", name: "새", activities: 3 },
  { id: "lamp", name: "등불", activities: 5 },
  { id: "nest", name: "둥지", activities: 10 },
  { id: "bench", name: "벤치", activities: 20 },
] as const;
export type DecorationId = (typeof DECORATIONS)[number]["id"];
