import "server-only";
import { createHmac } from "node:crypto";
import type { Provider } from "@/lib/login-rules";

// 회원 번호나 전화번호를 비밀키로 바꾼 값. 같은 사람이면 늘 같은 값이 나오지만 원래 값으로 되돌릴 수 없다.
// 비밀키 없이 해시만 쓰면 전화번호를 하나씩 넣어 보며 알아낼 수 있으므로 HMAC을 쓴다.
export function hideLoginId(provider: Provider, id: string) {
  const secret = process.env.LOGIN_ID_SECRET ?? "";
  if (secret.length < 32) throw new Error("LOGIN_ID_SECRET이 없습니다. .env.local을 확인하세요.");
  return createHmac("sha256", secret).update(`${provider}:${id}`).digest("hex");
}
