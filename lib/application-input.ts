import "server-only";
import { z } from "zod";
import { shortText } from "@/lib/http";
import { isDate } from "@/lib/time-rules";

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max}자까지 쓸 수 있습니다.`)
    .refine((text) => !text.includes("\0"));

export const ApplicationBody = z.object({
  title: shortText("활동 이름을", 200),
  organizer: optional(100),
  // javascript: 같은 주소가 링크로 들어가지 않게 웹 주소만 받는다.
  url: z
    .url({ protocol: /^https?$/, error: "https://로 시작하는 주소를 입력해 주세요." })
    .max(2000)
    .nullable(),
  deadline: z.string().refine(isDate, "날짜를 확인해 주세요.").nullable(),
  status: z.enum(["interested", "applied", "accepted", "rejected"]),
  note: optional(1000),
});
