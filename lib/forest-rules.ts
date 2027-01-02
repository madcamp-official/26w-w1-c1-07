import type { Trait } from "@/lib/tree-rules";

// 다른 사람의 나무에서 볼 수 있는 것의 전부. 기록의 내용이나 개수는 넣지 않는다.
export type ForestTree = {
  id: string;
  // 내가 붙인 별칭. 없으면 익명 이름을 보여 준다.
  alias: string | null;
  nickname: string;
  length: number;
  stage: number;
  shape: Trait | null;
  // 나무가 시든 정도(0~3). 며칠 쉬었는지는 보내지 않는다.
  wither: number;
};
export const treeName = ({ alias, nickname }: Pick<ForestTree, "alias" | "nickname">) =>
  alias ?? nickname;

export const CHEERS = { water: "물", fertilizer: "비료" } as const;
export type CheerKind = keyof typeof CHEERS;

export const MAX_FRIENDS = 100;
export const MAX_MEMBERS = 30;
export const MAX_GROUPS = 10;
export const MAX_GOALS = 10;
export const MAX_TREES = 30;

// 두 나무가 얼마나 다른지. 길이와 단계, 모양이 비슷할수록 0에 가깝다.
export function difference(a: ForestTree, b: ForestTree) {
  const size = Math.abs(a.length - b.length) / Math.max(20, a.length, b.length);
  return Math.min(1, size * 0.7 + (a.stage === b.stage ? 0 : 0.15) + (a.shape === b.shape ? 0 : 0.15));
}

// 무엇에 관심이 있는지 나타내는 표. 예: { "trait:문제 해결": 3, "kind:프로젝트": 2 }
export type Interests = Map<string, number>;

// 두 사람의 관심사가 얼마나 비슷한지(0~1). 기록이 없으면 0이다.
export function similarity(a: Interests, b: Interests) {
  const size = (map: Interests) => Math.sqrt([...map.values()].reduce((sum, value) => sum + value * value, 0));
  const whole = size(a) * size(b);
  if (whole === 0) return 0;
  return [...a].reduce((sum, [name, value]) => sum + value * (b.get(name) ?? 0), 0) / whole;
}

// 서로 비슷한 친구가 옆에 서도록 한 줄로 세운다. 첫 사람과 가장 비슷한 사람을 이어 간다.
export function lineUp<T>(people: T[], alike: (a: T, b: T) => number): T[] {
  const left = [...people];
  const line = left.splice(0, 1);
  while (left.length > 0) {
    const last = line[line.length - 1];
    const best = left.reduce((top, person, i) => (alike(last, person) > alike(last, left[top]) ? i : top), 0);
    line.push(...left.splice(best, 1));
  }
  return line;
}
