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
