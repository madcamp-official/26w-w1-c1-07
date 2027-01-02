"use client";

import { useState } from "react";
import { PasswordForm } from "@/app/components/password-login";
import { PhoneLogin } from "@/app/components/phone-login";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { forgetContact } from "@/lib/contact-store";
import { openPage } from "@/lib/open-page";
import { PROVIDERS, type Provider } from "@/lib/login-rules";

type Props = {
  nickname: string;
  guest: boolean;
  providers: Provider[];
  message: string | null;
  kakaoReady: boolean;
};

// 로그인 수단 연결, 로그아웃, 탈퇴
export function AccountPanel({ nickname, guest, providers, message, kakaoReady }: Props) {
  const [addingPhone, setAddingPhone] = useState(false);
  const [addingId, setAddingId] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { busy, error, run } = useSend();
  const leave = () => {
    forgetContact();
    openPage("/login");
  };

  return (
    <section className="account-panel">
      {message && <p role="status">{message}</p>}
      <p>다른 사용자에게 보이는 이름: {nickname}</p>
      <p>
        연결한 로그인 수단:{" "}
        {providers.map((provider) => PROVIDERS[provider]).join(", ") || "없음"}
      </p>
      {guest && (
        <p className="check">
          게스트로 쓰고 있습니다. 쿠키를 지우거나 30일 동안 쓰지 않으면 기록을 되찾을 수 없습니다. 아래에서
          로그인 수단을 연결하면 지금 기록이 그대로 이어집니다.
        </p>
      )}
      <div className="actions">
        {!providers.includes("password") && !addingId && (
          <button type="button" className="quiet" onClick={() => setAddingId(true)}>
            아이디 만들기
          </button>
        )}
        {!providers.includes("kakao") && kakaoReady && (
          <a href="/api/auth/kakao">카카오 연결하기</a>
        )}
        {!providers.includes("phone") && !addingPhone && (
          <button type="button" className="quiet" onClick={() => setAddingPhone(true)}>
            전화번호 연결하기
          </button>
        )}
      </div>
      {addingId && !providers.includes("password") && <PasswordForm joining submit="아이디 만들기" />}
      {addingPhone && !providers.includes("phone") && <PhoneLogin />}

      {error && <p role="alert">{error}</p>}
      {confirming ? (
        <div className="actions">
          <span>일기, 활동, 문서가 모두 지워지고 되돌릴 수 없습니다. {guest ? "모두 지울까요?" : "탈퇴할까요?"}</span>
          <button
            type="button"
            className="quiet"
            disabled={busy}
            onClick={() => setConfirming(false)}
          >
            취소
          </button>
          <button
            type="button"
            className="danger"
            disabled={busy}
            onClick={() => run(api.deleteAccount, leave)}
          >
            {guest ? "모두 지우기" : "탈퇴"}
          </button>
        </div>
      ) : (
        <div className="actions">
          <button
            type="button"
            className="quiet"
            disabled={busy}
            onClick={() => setConfirming(true)}
          >
            {guest ? "기록 모두 지우고 나가기" : "탈퇴"}
          </button>
          {/* 게스트가 로그아웃하면 기록을 다시 열 수 없으므로 탈퇴만 보여 준다. */}
          {!guest && (
            <button
              type="button"
              className="quiet"
              disabled={busy}
              onClick={() => run(api.logout, leave)}
            >
              로그아웃
            </button>
          )}
        </div>
      )}
    </section>
  );
}
