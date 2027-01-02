// 로그인 화면과 서버가 함께 쓰는 규칙
export const PROVIDERS = { kakao: "카카오", phone: "전화번호", password: "아이디" } as const;
export type Provider = keyof typeof PROVIDERS;

// 아이디와 비밀번호의 규칙
export const ID_RULE = "아이디는 영문 소문자와 숫자로 4~20자까지 쓸 수 있습니다.";
export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 100;
export const PASSWORD_RULE = `비밀번호는 ${MIN_PASSWORD}~${MAX_PASSWORD}자로 정해 주세요.`;
// 이만큼 틀리면 잠시 로그인하지 못한다.
export const MAX_FAILURES = 10;
export const LOCK_MINUTES = 15;

// 대문자는 소문자로 바꾼다. 쓸 수 없는 아이디면 null을 돌려준다.
export function toLoginId(input: string) {
  const id = input.trim().toLowerCase();
  return /^[a-z0-9]{4,20}$/.test(id) ? id : null;
}

// 주소의 ?message= 뒤에 오는 값과 화면에 보일 문구
export const LOGIN_MESSAGES = {
  cancelled: "카카오 로그인을 취소했습니다.",
  failed: "로그인하지 못했습니다. 다시 시도해 주세요.",
  expired: "가입 시간이 지났습니다. 다시 로그인해 주세요.",
  used: "이미 다른 계정에 연결된 로그인 수단입니다.",
  already: "이 계정에는 같은 종류의 로그인 수단이 이미 연결되어 있습니다.",
  linked: "로그인 수단을 연결했습니다.",
} as const;
export type LoginMessage = keyof typeof LOGIN_MESSAGES;

export function getLoginMessage(key: unknown) {
  return typeof key === "string" && Object.hasOwn(LOGIN_MESSAGES, key)
    ? LOGIN_MESSAGES[key as LoginMessage]
    : null;
}

// 010-1234-5678을 +821012345678로 바꾼다. 휴대폰 번호가 아니면 null을 돌려준다.
export function toInternationalPhone(input: string) {
  const digits = input.replace(/[\s-]/g, "");
  return /^01[016789]\d{7,8}$/.test(digits) ? `+82${digits.slice(1)}` : null;
}
