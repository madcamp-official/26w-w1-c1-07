// 브라우저와 서버가 함께 쓰는 규칙
export const MAX_DIARY_LENGTH = 10000;

type CheckResult = { ok: true; content: string } | { ok: false; error: string };

// 요청으로 받은 값에서 일기 내용을 꺼내고, 저장해도 되는지 검사한다.
export function checkDiary(body: unknown): CheckResult {
  const content =
    typeof body === "object" && body !== null && "content" in body ? body.content : null;

  if (typeof content !== "string" || content.trim() === "") {
    return { ok: false, error: "일기 내용을 입력해 주세요." };
  }
  if (content.length > MAX_DIARY_LENGTH) {
    return {
      ok: false,
      error: `일기는 ${MAX_DIARY_LENGTH.toLocaleString("ko-KR")}자까지 쓸 수 있습니다.`,
    };
  }
  // PostgreSQL의 text에는 널 문자(\0)를 저장할 수 없다.
  if (content.includes("\0")) {
    return { ok: false, error: "저장할 수 없는 문자가 있습니다." };
  }
  return { ok: true, content };
}
