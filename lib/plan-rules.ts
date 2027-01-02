export const PLAN_KINDS = { event: "예정일", goal: "목표" } as const;
export type PlanKind = keyof typeof PLAN_KINDS;

export const APPLICATION_STATUS = {
  interested: "관심 있음",
  applied: "지원함",
  accepted: "합격",
  rejected: "불합격",
} as const;
export type ApplicationStatus = keyof typeof APPLICATION_STATUS;

export type ApplicationInput = {
  title: string;
  organizer: string;
  url: string | null;
  deadline: string | null;
  status: ApplicationStatus;
  note: string;
};

export type Recommendation = {
  title: string;
  organizer: string;
  url: string;
  // 페이지에서 확인한 마감일. 찾지 못했으면 null이다.
  deadline: string | null;
  reason: string;
};
export const MAX_PROMPT_LENGTH = 500;
