import type { Category } from "@/lib/activity-rules";

// 활동 나무의 다섯 가지. 왼쪽 아래부터 시계 방향이다.
export const BRANCHES = [
  { name: "동아리·봉사", categories: ["동아리·학회", "봉사"], angle: -172 },
  { name: "프로젝트", categories: ["프로젝트"], angle: -136 },
  { name: "대회·공모전", categories: ["대회·공모전"], angle: -90 },
  { name: "인턴·아르바이트", categories: ["인턴·아르바이트"], angle: -44 },
  // 종류를 아직 정하지 않은 활동도 여기에 둔다.
  { name: "배움·기타", categories: ["수업·교육", "자격·어학", "기타", null], angle: -8 },
] as const satisfies { name: string; categories: readonly (Category | null)[]; angle: number }[];

export type Point = { x: number; y: number };
export type Twig = { from: Point; bend: Point; to: Point; width: number };
export type LeafSpot = Point & { id: string; turn: number };
export type Branch = { name: string; count: number; main: Twig; twigs: Twig[]; leaves: LeafSpot[]; sign: Point };

const ON_BRANCH = 8; // 큰 가지에 바로 달리는 잎의 수
const ON_TWIG = 6; // 잎이 더 많아지면 잔가지가 하나씩 생긴다.
const radian = (degree: number) => (degree * Math.PI) / 180;
const move = ({ x, y }: Point, angle: number, distance: number): Point => ({
  x: x + Math.cos(radian(angle)) * distance,
  y: y + Math.sin(radian(angle)) * distance,
});

// 휘어진 가지 위의 한 점과 그곳에서 가지가 향하는 방향
function along({ from, bend, to }: Twig, t: number) {
  const mix = (axis: "x" | "y") =>
    (1 - t) ** 2 * from[axis] + 2 * (1 - t) * t * bend[axis] + t ** 2 * to[axis];
  const slope = (axis: "x" | "y") => (1 - t) * (bend[axis] - from[axis]) + t * (to[axis] - bend[axis]);
  return { point: { x: mix("x"), y: mix("y") }, angle: (Math.atan2(slope("y"), slope("x")) * 180) / Math.PI };
}

function hang(twig: Twig, ids: string[], start: number): LeafSpot[] {
  return ids.map((id, i) => {
    const { point, angle } = along(twig, start + ((1 - start) * (i + 0.5)) / ids.length);
    const turn = angle + (i % 2 ? 52 : -52);
    return { id, turn, ...move(point, turn, 5) };
  });
}

// 활동의 수만큼 줄기와 가지가 길어지고, 자리가 모자라면 잔가지가 생긴다.
export function growBranches(activities: { id: string; category: Category | null }[]) {
  const trunk = 120 + Math.min(150, activities.length * 7);
  const root = { x: 0, y: 0 };
  const fork = { x: 0, y: -trunk };
  const branches = BRANCHES.map(({ name, categories, angle }, index): Branch => {
    const ids = activities
      .filter(({ category }) => (categories as readonly (Category | null)[]).includes(category))
      .map(({ id }) => id);
    const extra = Math.max(0, ids.length - ON_BRANCH);
    const count = Math.ceil(extra / ON_TWIG);
    const reach = 150 + Math.min(ids.length, ON_BRANCH) * 24 + count * 34;
    // 아래쪽 가지는 줄기의 중간에서 나온다.
    const low = index === 0 || index === 4;
    const from = low ? { x: 0, y: -trunk * 0.72 } : fork;
    const main: Twig = {
      from,
      bend: index === 2 ? move(from, -96, reach * 0.5) : move(from, angle < -90 ? angle + 34 : angle - 34, reach * 0.62),
      to: move(from, angle, reach),
      width: 7 + Math.min(9, ids.length),
    };
    const twigs: Twig[] = [];
    const leaves = hang(main, ids.slice(0, ON_BRANCH), 0.32);
    for (let i = 0; i < count; i += 1) {
      const { point, angle: way } = along(main, 0.3 + (0.62 * (i + 0.5)) / count);
      const inside = ids.slice(ON_BRANCH + i * ON_TWIG, ON_BRANCH + (i + 1) * ON_TWIG);
      const turn = way + (i % 2 ? 58 : -58);
      const long = 62 + inside.length * 13;
      const twig = { from: point, bend: move(point, turn - 16, long * 0.55), to: move(point, turn, long), width: 5 };
      twigs.push(twig);
      leaves.push(...hang(twig, inside, 0.25));
    }
    return { name, count: ids.length, main, twigs, leaves, sign: move(main.to, angle, low ? 86 : index === 2 ? 36 : 58) };
  });

  const points = branches.flatMap(({ leaves, twigs, sign }) => [sign, ...leaves, ...twigs.map(({ to }) => to)]);
  const left = Math.min(-330, ...points.map(({ x }) => x)) - 90;
  const right = Math.max(330, ...points.map(({ x }) => x)) + 90;
  const top = Math.min(...points.map(({ y }) => y)) - 50;
  return { trunk, root, branches, box: { x: left, y: top, width: right - left, height: 70 - top } };
}
