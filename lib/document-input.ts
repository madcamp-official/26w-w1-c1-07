import "server-only";
import { z } from "zod";
import {
  DOC_TYPE_NAMES,
  MAX_COMPANIES,
  MAX_POSTING_LENGTH,
  type Language,
} from "@/lib/document-rules";

// 문서를 만들 때 받는 내용의 형식
const text = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .refine((value) => !value.includes("\0"));
const optional = (max: number, message: string) =>
  text(max, message)
    .nullable()
    .transform((value) => value || null);

const common = {
  type: z.enum(DOC_TYPE_NAMES),
  language: z.enum(["ko", "en"] satisfies Language[]),
};
const job = text(100, "희망 직무는 100자까지 쓸 수 있습니다.").min(1, "희망 직무를 입력해 주세요.");
const company = text(100, "회사 이름은 100자까지 쓸 수 있습니다.");
const posting = optional(
  MAX_POSTING_LENGTH,
  `채용 공고는 ${MAX_POSTING_LENGTH.toLocaleString("ko-KR")}자까지 쓸 수 있습니다.`,
);

export const DocBody = z.object({
  ...common,
  targetJob: job,
  company: company.nullable().transform((value) => value || null),
  posting,
});
export const DocBatchBody = z.object({
  ...common,
  companies: z
    .array(
      z.object({
        company: company.min(1, "회사 이름을 입력해 주세요."),
        targetJob: job,
        posting,
      }),
    )
    .min(1, "기업을 하나 이상 입력해 주세요.")
    .max(MAX_COMPANIES, `한 번에 ${MAX_COMPANIES}곳까지 만들 수 있습니다.`),
});

export const CREATE_ERRORS = {
  no_materials: "아직 모은 활동이 없습니다. 일기나 파일에서 활동을 먼저 수집해 주세요.",
  busy: "지금 만들고 있는 문서가 있습니다. 끝난 뒤 다시 시도해 주세요.",
} as const;
