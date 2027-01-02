import { connection } from "next/server";
import { isKakaoReady } from "@/lib/kakao";

export async function KakaoLogin() {
  await connection(); // 서버를 켤 때의 설정을 읽는다.
  if (!isKakaoReady()) {
    return (
      <button type="button" disabled>
        카카오로 시작하기 (준비 중)
      </button>
    );
  }
  return (
    // 화면이 아니라 API로 가는 주소이므로 미리 불러오지 않는 a 태그를 쓴다.
    <a className="kakao-button" href="/api/auth/kakao">
      카카오로 시작하기
    </a>
  );
}
