// 활동의 칸과 규칙. 브라우저와 서버가 함께 쓴다.
import type { Profile } from "@/lib/profile-rules";

export const FIELD_LABELS = {
  role: "역할",
  situation: "상황",
  reason: "이유",
  action: "한 일",
  difficulty: "어려움",
  result: "결과",
  award: "수상",
  learned: "배운 점",
} as const;

export type FieldName = keyof typeof FIELD_LABELS;
export const FIELD_NAMES = Object.keys(FIELD_LABELS) as FieldName[];

// diary: 일기에서 찾음, file: 올린 파일에서 찾음, answer: 문서를 만들 때 답한 내용, manual: 직접 씀
export type Source = "diary" | "file" | "answer" | "manual";

// AI가 제안한 칸. source가 null이면 근거 문장을 원문에서 찾지 못했다는 뜻이다.
export type ProposedField = {
  field: FieldName;
  value: string;
  quote: string | null;
  source: "diary" | "file" | null;
};

export type ActivityProposal = {
  // 일기를 고쳐 다시 찾은 것이면, 수집했을 때 바뀔 활동의 번호
  replaces?: string | null;
  unsure: boolean;
  title: string;
  periodStart: string | null;
  periodEnd: string | null;
  ongoing: boolean;
  fields: ProposedField[];
  skills: string[];
  traits: string[];
};

// 특성 레이더의 여섯 역량. 포트폴리오의 핵심 역량도 여기에서 고른다.
export const TRAITS = [
  "직무 적합성",
  "문제 해결",
  "의사소통",
  "협업·리더십",
  "자기주도성",
  "디지털·AI 활용",
] as const;

// 활동의 종류. 찾아보기에서 쓴다.
export const CATEGORIES = [
  "대회·공모전",
  "프로젝트",
  "인턴·아르바이트",
  "동아리·학회",
  "수업·교육",
  "봉사",
  "자격·어학",
  "기타",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const STORY_TYPES = ["가치관", "성격", "계기", "직무 관심"] as const;

export type StoryProposal = {
  type: (typeof STORY_TYPES)[number];
  value: string;
  quote: string | null;
  source: "diary" | "file" | null;
};

export type Proposal =
  | { id: string; kind: "activity"; data: ActivityProposal }
  | { id: string; kind: "story"; data: StoryProposal }
  | { id: string; kind: "profile"; data: Omit<Profile, "targetJob"> };

// 활동이 문서에서 어떤 칸으로 쓰이는지와 관계없이, 이름이 비슷하면 같은 활동일 수 있다고 알린다.
export function findSimilar<T extends { title: string }>(activities: T[]): [T, T][] {
  const pieces = (title: string) => {
    const text = title.toLowerCase().replaceAll("아르바이트", "알바").replace(/[^\p{L}\p{N}]/gu, "");
    return new Set(Array.from({ length: Math.max(1, text.length - 1) }, (_, i) => text.slice(i, i + 2)));
  };
  const all = activities.map((activity) => ({ activity, set: pieces(activity.title) }));
  return all.flatMap(({ activity, set }, i) =>
    all.slice(i + 1).flatMap((other): [T, T][] => {
      const shared = [...set].filter((piece) => other.set.has(piece)).length;
      return (2 * shared) / (set.size + other.set.size) >= 0.6 ? [[activity, other.activity]] : [];
    }),
  );
}

export const MAX_FIELD_LENGTH = 2000;

// 2026, 2026-10, 2026-10-05 중 하나이고 실제로 있는 날짜인지 확인한다.
export function isPeriod(text: string) {
  const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(text);
  if (!match) return false;
  const [, year, month = "01", day = "01"] = match;
  const date = new Date(`${year}-${month}-${day}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(`${year}-${month}-${day}`);
}

export function formatPeriod(activity: {
  periodStart: string | null;
  periodEnd: string | null;
  ongoing: boolean;
}) {
  const { periodStart, periodEnd, ongoing } = activity;
  if (!periodStart && !periodEnd && !ongoing) return "기간 모름";
  if (!ongoing && periodStart && periodStart === periodEnd) return periodStart;
  return `${periodStart ?? "시작일 모름"} ~ ${ongoing ? "진행 중" : (periodEnd ?? "종료일 모름")}`;
}

// 채워진 칸을 보고 이 활동으로 만들 수 있는 문서와 아직 필요한 칸을 알려 준다.
export function getReadiness(activity: {
  periodStart: string | null;
  fields: { field: FieldName; value: string }[];
}) {
  const filled = new Set(
    activity.fields.filter((item) => item.value.trim() !== "").map((item) => item.field),
  );
  const missing = (names: FieldName[]) =>
    names.filter((name) => !filled.has(name)).map((name) => FIELD_LABELS[name]);

  const resume = [...(activity.periodStart ? [] : ["기간"]), ...missing(["role", "action"])];
  const portfolio = [...resume, ...missing(["situation", "result"])];
  const essay = [...portfolio, ...missing(["reason", "difficulty", "learned"])];

  if (essay.length === 0) return { message: "자기소개서 이야기로 쓸 수 있어요", missing: [] };
  if (portfolio.length === 0) {
    return { message: "포트폴리오 대표 활동으로 쓸 수 있어요", missing: essay };
  }
  if (resume.length === 0) return { message: "이력서 한 줄을 쓸 수 있어요", missing: portfolio };
  return { message: "내용이 조금 더 필요해요", missing: resume };
}
