"use client";

import { Suspense, type ReactNode } from "react";
import { PasswordLogin } from "@/app/components/password-login";
import { PhoneLogin } from "@/app/components/phone-login";
import { isPhoneReady } from "@/lib/phone-login";

// 시작하는 방법 모음. 시작 화면과 숲 구경에서 함께 쓴다.
// kakao는 서버의 설정을 읽어야 해서 서버에서 만들어 넘긴다. next는 아이디로 로그인한 뒤 갈 곳이다.
type Props = { kakao: ReactNode; next?: string; newcomer?: boolean };

export function StartWays({ kakao, next = "/", newcomer }: Props) {
  return (
    <>
      <PasswordLogin next={next} newcomer={newcomer} />
      <p className="or">또는</p>
      <div className="other-ways">
        <Suspense fallback={<p>불러오는 중...</p>}>{kakao}</Suspense>
        <a className="button-link guest-button" href="/signup?guest">
          가입 없이 체험하기
        </a>
      </div>
      {isPhoneReady && (
        <details>
          <summary>전화번호로 시작하기</summary>
          <PhoneLogin />
        </details>
      )}
    </>
  );
}
