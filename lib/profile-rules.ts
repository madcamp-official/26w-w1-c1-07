// 내 정보의 칸과 규칙. 브라우저와 서버가 함께 쓴다.

// 종류마다 두 칸의 이름이 다르다. range가 true이면 시작과 끝을, 아니면 날짜 하나만 받는다.
export const ENTRY_KINDS = {
  education: { label: "학력", title: "학교", detail: "전공과 학위", range: true },
  career: { label: "경력", title: "회사", detail: "직무와 한 일", range: true },
  certificate: { label: "자격증", title: "자격증 이름", detail: "발급 기관", range: false },
  language: { label: "어학", title: "시험 이름", detail: "점수나 등급", range: false },
  award: { label: "수상", title: "상 이름", detail: "주최 기관", range: false },
} as const;

export type EntryKind = keyof typeof ENTRY_KINDS;
export const ENTRY_KIND_NAMES = Object.keys(ENTRY_KINDS) as EntryKind[];

export type ProfileEntry = {
  kind: EntryKind;
  title: string;
  detail: string;
  periodStart: string | null;
  periodEnd: string | null;
};

// 이름과 연락처. 서버에 저장하지 않고 브라우저에만 둔다(contact-store.ts).
export const CONTACT_NAMES = ["name", "email", "phone", "link"] as const;
export type ContactName = (typeof CONTACT_NAMES)[number];
export type Contact = Record<ContactName, string>;
export const EMPTY_CONTACT: Contact = { name: "", email: "", phone: "", link: "" };

// 서버에 저장하는 내 정보
export type Profile = {
  targetJob: string;
  entries: ProfileEntry[];
};

export const EMPTY_PROFILE: Profile = {
  targetJob: "",
  entries: [],
};

export function formatEntryPeriod(
  { kind, periodStart, periodEnd }: ProfileEntry,
  present = "현재",
) {
  if (!ENTRY_KINDS[kind].range) return periodStart ?? "";
  if (!periodStart && !periodEnd) return "";
  return `${periodStart ?? ""} ~ ${periodEnd ?? present}`.trim();
}
