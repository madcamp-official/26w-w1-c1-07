"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/lib/api-client";
import { ID_RULE, MAX_PASSWORD, MIN_PASSWORD, PASSWORD_RULE, toLoginId } from "@/lib/login-rules";
import { openPage } from "@/lib/open-page";

// 아이디 로그인과 회원가입. newcomer면 회원가입을 먼저 보여 준다.
export function PasswordLogin({ next = "/", newcomer = false }: { next?: string; newcomer?: boolean }) {
  const [joining, setJoining] = useState(newcomer);
  return (
    <section className="password-login" aria-label={joining ? "회원가입" : "로그인"}>
      <PasswordForm key={String(joining)} joining={joining} next={next} />
      <p className="switch">
        {joining ? "이미 계정이 있나요?" : "처음 오셨나요?"}{" "}
        <button type="button" className="bare" onClick={() => setJoining(!joining)}>
          {joining ? "로그인" : "회원가입"}
        </button>
      </p>
    </section>
  );
}

// joining이면 새 아이디를 정한다. 로그인한 게스트가 쓰면 지금 계정에 연결된다.
// next는 로그인한 뒤 갈 곳이다.
type FormProps = { joining: boolean; submit?: string; next?: string };

export function PasswordForm({ joining, submit, next: home = "/" }: FormProps) {
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (joining) {
      if (!toLoginId(id)) return setError(ID_RULE);
      if (password.length < MIN_PASSWORD) return setError(PASSWORD_RULE);
      if (password !== again) return setError("비밀번호가 서로 다릅니다. 다시 확인해 주세요.");
    }
    setBusy(true);
    setError("");
    const { error, next } = joining
      ? await api.registerPassword(id, password)
      : { error: await api.loginWithPassword(id, password), next: home };
    // 이전 사용자의 화면이 남지 않도록 페이지를 새로 연다.
    if (!error) return openPage(next);
    setError(error);
    setBusy(false);
  }

  return (
    <form className="password-form" onSubmit={handleSubmit}>
      <label>
        아이디
        <input
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={20}
          value={id}
          onChange={(event) => setId(event.target.value)}
        />
      </label>
      <label>
        비밀번호
        <input
          type="password"
          required
          autoComplete={joining ? "new-password" : "current-password"}
          maxLength={MAX_PASSWORD}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      {joining && (
        <>
          <label>
            비밀번호 확인
            <input
              type="password"
              required
              autoComplete="new-password"
              maxLength={MAX_PASSWORD}
              value={again}
              onChange={(event) => setAgain(event.target.value)}
            />
          </label>
          <p className="hints">
            {ID_RULE} {PASSWORD_RULE} 이메일과 전화번호를 받지 않아서, 잊어버리면 찾아 드릴 수 없어요.
          </p>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy}>
        {busy ? "확인하는 중..." : (submit ?? (joining ? "회원가입" : "로그인"))}
      </button>
    </form>
  );
}
