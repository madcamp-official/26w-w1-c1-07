// 로그인 화면과 서버가 함께 쓰는 규칙
export const PROVIDERS = { kakao: "카카오", phone: "전화번호" } as const;
export type Provider = keyof typeof PROVIDERS;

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

// 약관의 내용을 바꾸면 버전도 바꾼다. 배포하기 전에 팀이 내용을 확인해야 하는 초안이다.
export const TERMS_VERSION = "2027-01-01-draft-2";
export const TERMS = [
  {
    title: "서비스 이용약관",
    body: "초록은 일기와 활동을 기록하고 문서로 만드는 서비스입니다. AI가 쓴 글에는 틀린 내용이 있을 수 있으므로, 제출하기 전에 직접 확인해야 합니다.",
  },
  {
    title: "개인정보 수집과 이용",
    body: "직접 쓴 일기와 활동, 첨부한 파일, 희망 직무와 이력, 만든 문서를 서비스 제공을 위해 저장합니다. 카카오 회원 번호와 전화번호는 본인인지 확인한 뒤 되돌릴 수 없는 값으로 바꿔 저장합니다. 이름과 연락처는 이 브라우저에만 저장합니다. 전화번호 인증은 Google Firebase가 처리하며, 인증을 마치면 Firebase에 삭제를 요청합니다. Google의 백업에서 완전히 지워지기까지 최대 180일이 걸릴 수 있습니다. 탈퇴하면 초록의 데이터베이스에 저장된 내용을 바로 지웁니다.",
  },
  {
    title: "일기와 활동의 AI 분석",
    body: "활동을 찾고 문서를 쓰기 위해 일기와 활동의 내용을 OpenAI에 보냅니다. 내 정보에 적은 이름과 연락처는 보내지 않고, 글에 들어 있는 전화번호와 이메일, 주민등록번호는 찾아서 가린 뒤 보냅니다. 사진과 PDF에 적힌 내용은 가리지 못합니다.",
  },
] as const;

// 010-1234-5678을 +821012345678로 바꾼다. 휴대폰 번호가 아니면 null을 돌려준다.
export function toInternationalPhone(input: string) {
  const digits = input.replace(/[\s-]/g, "");
  return /^01[016789]\d{7,8}$/.test(digits) ? `+82${digits.slice(1)}` : null;
}
