import { createHash } from "node:crypto";

type Content = { title?: string; quote?: string | null; fields?: { quote: string | null }[] };

// 이미 처리한 제안과 같은지 알아볼 표시. 제목과 근거 문장을 되돌릴 수 없는 값으로 바꾼 것이다.
// 처리한 제안에는 내용을 지우고 이 값만 남긴다. db/migrations/018에도 같은 계산이 있다.
export function proposalMarks({ title, quote, fields = [] }: Content): string[] {
  const quotes = [quote, ...fields.map((field) => field.quote)].filter(Boolean);
  const texts = [...(title === undefined ? [] : [`title:${title}`]), ...quotes.map((text) => `quote:${text}`)];
  return [...new Set(texts)].map((text) => createHash("sha256").update(text).digest("hex"));
}
