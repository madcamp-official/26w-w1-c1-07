import type { JoinResult } from "@/lib/forest";

// 친구나 그룹의 코드를 입력했을 때의 안내
export const JOIN_ERRORS: Record<Exclude<JoinResult, "ok">, string> = {
  not_found: "맞는 코드를 찾지 못했습니다. 코드를 다시 확인해 주세요.",
  self: "내 친구 코드입니다. 친구의 코드를 입력해 주세요.",
  already: "이미 추가했습니다.",
  full: "더 추가할 수 없습니다.",
};
