import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// 일부러 느리고 메모리를 많이 쓰게 해서, DB가 새어도 비밀번호를 하나씩 넣어 보기 어렵게 한다.
// 이 값을 바꾸면 전에 가입한 사람이 로그인할 수 없다.
const COST = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const KEY_LENGTH = 32;

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    // 같은 한글도 기기마다 다르게 저장될 수 있어 한 가지 형태로 맞춘다.
    scrypt(password.normalize("NFC"), salt, KEY_LENGTH, COST, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

// 아이디가 없을 때는 null을 넣는다. 걸리는 시간으로 아이디가 있는지 알 수 없도록 똑같이 계산한다.
export async function checkPassword(password: string, stored: string | null) {
  const [salt, key] = (stored ?? `${"0".repeat(32)}:${"0".repeat(KEY_LENGTH * 2)}`).split(":");
  const same = timingSafeEqual(await derive(password, Buffer.from(salt, "hex")), Buffer.from(key, "hex"));
  return stored !== null && same;
}
