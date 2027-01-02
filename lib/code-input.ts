import "server-only";
import { z } from "zod";

// 친구 코드와 그룹 코드. 소문자나 빈칸을 섞어 써도 받는다.
export const CodeBody = z.object({
  code: z
    .string()
    .transform((text) => text.replace(/[\s-]/g, "").toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9]{8}$/, "코드 8자리를 입력해 주세요.")),
});
