"use client";

import type { ConfirmationResult } from "firebase/auth";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "@/lib/api-client";
import { openPage } from "@/lib/open-page";
import { toInternationalPhone } from "@/lib/login-rules";
import { confirmCode, getPhoneError, isPhoneReady, sendCode } from "@/lib/phone-login";

const RESEND_SECONDS = 60;

export function PhoneLogin() {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const captcha = useRef<HTMLDivElement>(null);

  // 문자를 연달아 보내지 못하도록 1분을 센다.
  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function send() {
    const number = toInternationalPhone(phone);
    if (!number || !captcha.current) return setError("휴대폰 번호를 확인해 주세요.");
    setBusy(true);
    setError("");
    try {
      setConfirmation(await sendCode(number, captcha.current));
      setCode("");
      setWait(RESEND_SECONDS);
    } catch (failure) {
      console.error("문자 보내기 실패:", failure);
      setError(getPhoneError(failure));
    }
    setBusy(false);
  }

  async function login(result: ConfirmationResult) {
    setBusy(true);
    setError("");
    try {
      const { error, next } = await api.loginWithPhone(await confirmCode(result, code));
      // 이전 사용자의 화면이 남지 않도록 페이지를 새로 연다.
      if (!error) return openPage(next);
      setError(error);
    } catch (failure) {
      setError(getPhoneError(failure));
    }
    setBusy(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirmation) login(confirmation);
    else send();
  }

  if (!isPhoneReady) return <p className="hints">전화번호 로그인은 아직 준비 중입니다.</p>;
  return (
    <form className="phone-login" onSubmit={handleSubmit}>
      <label>
        휴대폰 번호
        <input
          type="tel"
          autoComplete="tel"
          required
          placeholder="010-0000-0000"
          value={phone}
          disabled={busy || confirmation !== null}
          onChange={(event) => setPhone(event.target.value)}
        />
      </label>
      {confirmation && (
        <label>
          문자로 받은 인증번호 6자리
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            pattern="[0-9]{6}"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <div ref={captcha} />
      <div className="actions">
        {confirmation && (
          <>
            <button
              type="button"
              className="quiet"
              disabled={busy}
              onClick={() => setConfirmation(null)}
            >
              번호 바꾸기
            </button>
            <button type="button" className="quiet" disabled={busy || wait > 0} onClick={send}>
              {wait > 0 ? `다시 받기 (${wait}초)` : "다시 받기"}
            </button>
          </>
        )}
        <button type="submit" disabled={busy}>
          {busy ? "확인하는 중..." : confirmation ? "확인" : "인증번호 받기"}
        </button>
      </div>
      <p className="hints">
        번호를 확인하고 문자를 보내기 위해 전화번호가 Google(미국)에 전달됩니다. 이 화면은 Google의{" "}
        <a href="https://policies.google.com/privacy">개인정보처리방침</a>과{" "}
        <a href="https://policies.google.com/terms">약관</a>에 따라 reCAPTCHA로 보호됩니다.
      </p>
    </form>
  );
}
