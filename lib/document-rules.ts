// 문서(이력서, 포트폴리오, 자기소개서)의 규칙. 브라우저와 서버가 함께 쓴다.

export const DOC_TYPES = {
  resume: { label: "이력서", about: "모든 경력과 경험을 한두 줄씩 정리해요." },
  portfolio: { label: "포트폴리오", about: "대표 활동 3개를 자세히 보여 줘요." },
  essay: { label: "자기소개서", about: "다섯 가지 항목을 글로 써요." },
} as const;
export type DocType = keyof typeof DOC_TYPES;
export const DOC_TYPE_NAMES = Object.keys(DOC_TYPES) as DocType[];

export const LANGUAGES = { ko: "국문", en: "영문" } as const;
export type Language = keyof typeof LANGUAGES;
export const docLabel = ({ type, language }: { type: DocType; language: Language }) =>
  language === "ko"
    ? DOC_TYPES[type].label
    : { resume: "영문 이력서", portfolio: "영문 포트폴리오", essay: "영문 커버레터" }[type];

// 항목의 종류. 종류에 따라 글의 모양과 놓이는 자리가 다르다.
export type ItemKind = "essay" | "intro" | "strength" | "activity" | "career" | "experience";

// 대표 활동의 소제목. 이 순서로 쓴다.
export const ACTIVITY_LABELS = ["상황", "역할", "행동", "결과", "배운 점"] as const;

// 국문 자기소개서의 기본 항목. guide는 AI에게 주는 안내다.
export const ESSAY_TEMPLATE = [
  {
    title: "성장과정",
    charLimit: 600,
    guide: "가치관이나 관심이 생긴 계기와, 그것이 드러난 경험 하나를 쓴다.",
  },
  {
    title: "성격의 장단점",
    charLimit: 600,
    guide: "장점이 드러난 경험과, 단점 하나 및 그것을 고치려고 실제로 한 행동을 쓴다.",
  },
  {
    title: "직무 관련 경험",
    charLimit: 800,
    guide: "희망 직무와 가장 가까운 활동 1~2개를 상황, 맡은 일, 행동, 결과, 배운 점의 순서로 쓴다.",
  },
  {
    title: "지원동기",
    charLimit: 600,
    guide: "이 직무에 관심을 갖게 된 계기와 이어 온 경험을 쓴다. 회사를 고른 이유는 지원자의 답변이 있을 때만 쓴다.",
  },
  {
    title: "입사 후 포부",
    charLimit: 500,
    guide: "경험에서 배운 점을 직무에서 어떻게 살릴지 쓴다. 구체적인 계획은 지원자가 말한 것만 쓴다.",
  },
] as const;

// 영문 커버레터의 문단. 제목은 파일에 넣지 않는다. 영어는 같은 내용도 글자 수가 많다.
const COVER_LETTER_TEMPLATE = [
  {
    title: "Opening",
    charLimit: 500,
    guide: "지원하는 직무를 밝히고, 그 직무와 가장 가까운 경험 하나로 자신을 소개한다.",
  },
  {
    title: "Relevant Experience",
    charLimit: 1000,
    guide: "희망 직무와 가까운 활동 1~2개를 상황, 행동, 결과의 순서로 쓴다.",
  },
  {
    title: "Why This Role",
    charLimit: 600,
    guide: "이 직무에 관심을 갖게 된 계기를 쓴다. 회사를 고른 이유는 지원자의 답변이 있을 때만 쓴다.",
  },
  {
    title: "Closing",
    charLimit: 350,
    guide: "경험에서 배운 점을 직무에서 어떻게 살릴지 짧게 쓰고 끝맺는다.",
  },
] as const;
export const essayTemplate = (language: Language) =>
  language === "ko" ? ESSAY_TEMPLATE : COVER_LETTER_TEMPLATE;
// 회사를 고른 이유가 들어가는 항목
export const MOTIVATION_TITLES = ["지원동기", "Why This Role"];

const LABELS_EN: Record<string, string> = {
  상황: "Situation",
  역할: "Role",
  행동: "Action",
  결과: "Result",
  "배운 점": "Takeaway",
};
export const localizeLabel = (label: string | null, language: Language) =>
  language === "en" && label ? (LABELS_EN[label] ?? label) : label;
export const TRAITS_EN: Record<string, string> = {
  "직무 적합성": "Role Fit",
  "문제 해결": "Problem Solving",
  의사소통: "Communication",
  "협업·리더십": "Teamwork and Leadership",
  자기주도성: "Initiative",
  "디지털·AI 활용": "Digital and AI Skills",
};
export const hasKorean = (text: string) => /[가-힣]/.test(text);
export const MAX_AI_QUESTIONS = 5; // 회사를 고른 이유까지 더하면 최대 6개
export const MAX_POSTING_LENGTH = 8000;
export const MAX_COMPANIES = 10;
export const MAX_DOC_ANSWER_LENGTH = 2000;
export const MAX_DOC_CONTENT_LENGTH = 5000;

export type DocStatus = "planning" | "asking" | "writing" | "done" | "failed";

export type DocSummary = {
  id: string;
  type: DocType;
  language: Language;
  targetJob: string;
  company: string | null;
  status: DocStatus;
  createdAt: Date;
  // 문서를 만든 뒤에 고친 활동이 있는지
  outdated: boolean;
  // 확인이 필요한 문장이 있는지
  needsCheck: boolean;
};

export type DocQuestion = {
  id: string;
  itemTitle: string;
  question: string;
  // 답을 떠올리도록 함께 보여 줄 활동과 일기
  activityTitle: string | null;
  diary: string | null;
};

export type DocSentence = {
  text: string;
  label: string | null;
  newParagraph: boolean;
  problem: string | null;
  sources: { label: string; text: string }[];
};

export type DocItem = {
  id: string;
  kind: ItemKind;
  // 대표 활동, 경력, 경험이 가리키는 활동. 다른 항목이거나 활동을 지웠으면 null이다.
  activityId: string | null;
  // 글을 쓴 뒤에 재료가 된 활동을 고쳤는지
  outdated: boolean;
  // 대표 활동, 경력, 경험의 기간. 다른 항목은 null이다.
  period: string | null;
  title: string;
  charLimit: number;
  content: string | null;
  sentences: DocSentence[];
  // 활동을 동기화해 새로 쓴 글. 아직 반영하지 않았다.
  draft: DocSentence[] | null;
};

export type Doc = DocSummary & {
  notice: string | null;
  hasPosting: boolean;
  keywords: string[];
  translations: Record<string, string>;
  questions: DocQuestion[];
  items: DocItem[];
};

// 기간이 있어야 하는 항목인데 시작이나 끝을 모르면 제출하기 전에 채워야 한다.
export function needsPeriod({ kind, period }: Pick<DocItem, "kind" | "period">) {
  const dated = kind === "activity" || kind === "career" || kind === "experience";
  return dated && (period === null || period.includes("모름") || period.includes("unknown"));
}

// 화면과 Word 파일이 함께 쓰는 모양. 소제목이 있는 문단의 목록이다.
export type DocParagraph = {
  label: string | null;
  sentences: { text: string; problem: string | null }[];
};

const LABEL_AT_START = new RegExp(
  `^(${[...ACTIVITY_LABELS, ...Object.values(LABELS_EN)].join("|")}): ?`,
);

export function getParagraphs({
  kind,
  content,
  sentences,
}: Pick<DocItem, "kind" | "content"> & {
  sentences: Pick<DocSentence, "text" | "label" | "newParagraph" | "problem">[];
}): DocParagraph[] {
  if (content !== null) {
    // 직접 고친 글은 줄마다 나누고, 줄 앞의 "상황:"은 소제목으로 되돌린다.
    return content
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((line) => {
        const label = kind === "activity" ? (LABEL_AT_START.exec(line)?.[1] ?? null) : null;
        const text = (label ? line.replace(LABEL_AT_START, "") : line).trim();
        return { label, sentences: [{ text, problem: null }] };
      });
  }
  const paragraphs: DocParagraph[] = [];
  sentences.forEach(({ text, label, newParagraph, problem }, index) => {
    if (index === 0 || newParagraph) paragraphs.push({ label, sentences: [] });
    paragraphs[paragraphs.length - 1].sentences.push({ text, problem });
  });
  return paragraphs;
}

// 수정 창에 넣을 글. 이력서의 줄은 붙여 쓰고, 나머지 문단은 한 줄 띄운다.
export function getItemText(item: Pick<DocItem, "kind" | "content" | "sentences">) {
  if (item.content !== null) return item.content;
  const gap = item.kind === "career" || item.kind === "experience" ? "\n" : "\n\n";
  return getParagraphs(item)
    .map(({ label, sentences }) => {
      const text = sentences.map((sentence) => sentence.text).join(" ");
      return label ? `${label}: ${text}` : text;
    })
    .join(gap);
}

// 공백을 포함하고 줄바꿈은 빼고 센다.
export function countChars(text: string) {
  return [...text.replace(/\n/g, "")].length;
}
