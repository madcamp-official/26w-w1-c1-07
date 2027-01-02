// 서버에 오류를 남긴다. DB 오류의 detail에는 일기나 활동의 내용이 그대로 들어 있을 수 있어 위치만 적는다.
export function logError(label: string, error: unknown) {
  console.error(`${label}:`, error instanceof Error ? (error.stack ?? error.message) : "알 수 없는 오류");
}
