// 작업마다 쓰는 모델. 이름은 환경 변수에 두어, 코드를 고치지 않고 바꿀 수 있다.
//   AI_DIARY_MODEL: 일기에서 활동 찾기, 활동의 종류와 특성 정하기
//   AI_ANALYZE_MODEL: 파일과 양식 읽기, 활동 추천, 문서 설계, 짧은 글
//   AI_WRITE_MODEL: 자기소개서와 대표 활동처럼 긴 글, 항목 다시 쓰기
//   AI_CHECK_MODEL: 사실 검사
export type ModelEnv =
  | "AI_DIARY_MODEL"
  | "AI_ANALYZE_MODEL"
  | "AI_WRITE_MODEL"
  | "AI_CHECK_MODEL";

export function modelOf(env: ModelEnv) {
  // 나중에 생긴 설정이라, 없으면 전에 쓰던 모델을 쓴다.
  const fallback = env === "AI_DIARY_MODEL" ? process.env.AI_ANALYZE_MODEL : undefined;
  return process.env[env] || fallback || "";
}

// 100만 토큰의 가격(달러). 입력, 출력 순서. https://developers.openai.com/api/docs/pricing
const PRICES: Record<string, [number, number]> = {
  "gpt-6-luna": [0.1, 0.5],
  "gpt-6.1-terra": [1, 5],
  "gpt-6.2-sol": [2, 10],
  "gpt-6.3-astra": [8, 40],
};
// 모르는 모델은 비싼 쪽으로 계산해, 한도를 넘겨 쓰지 않게 한다.
const UNKNOWN = PRICES["gpt-6.3-astra"];

export function costOf(model: string, inputTokens: number, outputTokens: number) {
  const [input, output] = PRICES[model] ?? UNKNOWN;
  return (inputTokens * input + outputTokens * output) / 1_000_000;
}
