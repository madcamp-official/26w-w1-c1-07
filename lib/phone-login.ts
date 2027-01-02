// 브라우저에서 Firebase로 문자를 보내고 번호를 확인하는 코드
import type { ConfirmationResult } from "firebase/auth";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
};
export const isPhoneReady = Boolean(config.apiKey && config.authDomain && config.projectId);

// Firebase 코드는 크므로 전화번호 로그인을 쓸 때만 내려받는다.
async function load() {
  const [{ initializeApp }, auth] = await Promise.all([
    import("firebase/app"),
    import("firebase/auth"),
  ]);
  // 로그인 상태는 우리 서버의 쿠키로 관리하므로 Firebase가 브라우저에 따로 남기지 않게 한다.
  const instance = auth.initializeAuth(initializeApp(config), {
    persistence: auth.inMemoryPersistence,
  });
  instance.languageCode = "ko";
  // 개발 중에는 Firebase에 등록한 시험용 번호만 쓸 수 있고, 문자는 보내지 않는다.
  instance.settings.appVerificationDisabledForTesting = process.env.NODE_ENV === "development";
  return { auth, instance };
}
let loaded: ReturnType<typeof load> | undefined;
const getFirebase = () =>
  (loaded ??= load().catch((error) => {
    loaded = undefined;
    throw error;
  }));

// 문자를 보낸다. container는 자동 프로그램인지 검사하는 reCAPTCHA가 들어갈 자리이다.
export async function sendCode(phone: string, container: HTMLElement) {
  const { auth, instance } = await getFirebase();
  const slot = container.appendChild(document.createElement("div"));
  const verifier = new auth.RecaptchaVerifier(instance, slot, { size: "invisible" });
  try {
    return await auth.signInWithPhoneNumber(instance, phone, verifier);
  } finally {
    verifier.clear();
    slot.remove();
  }
}

export async function confirmCode(confirmation: ConfirmationResult, code: string) {
  const { user } = await confirmation.confirm(code);
  return user.getIdToken();
}

const MESSAGES: Record<string, string> = {
  "auth/invalid-phone-number": "전화번호를 확인해 주세요.",
  "auth/invalid-verification-code": "인증번호가 맞지 않습니다.",
  "auth/code-expired": "인증번호의 시간이 지났습니다. 다시 받아 주세요.",
  "auth/too-many-requests": "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
  "auth/operation-not-allowed": "지금은 이 번호로 문자를 보낼 수 없습니다. 카카오로 로그인해 주세요.",
  "auth/billing-not-enabled": "지금은 이 번호로 문자를 보낼 수 없습니다. 카카오로 로그인해 주세요.",
  // 개발 중에는 등록하지 않은 번호를 넣으면 이 오류가 난다.
  "auth/captcha-check-failed":
    process.env.NODE_ENV === "development"
      ? "Firebase에 시험용으로 등록한 번호가 아닙니다."
      : "자동 프로그램인지 확인하지 못했습니다. 페이지를 새로 고친 뒤 다시 시도해 주세요.",
  "auth/quota-exceeded": "지금은 문자를 보낼 수 없습니다. 카카오로 로그인해 주세요.",
};
export function getPhoneError(error: unknown) {
  const code = error instanceof Error && "code" in error ? String(error.code) : "";
  return MESSAGES[code] ?? "인증하지 못했습니다. 잠시 후 다시 시도해 주세요.";
}
