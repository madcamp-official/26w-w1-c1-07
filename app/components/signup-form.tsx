"use client";

import { useState, type FormEvent } from "react";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { openPage } from "@/lib/open-page";
import { TERMS } from "@/lib/login-rules";

export function SignupForm({ guest }: { guest: boolean }) {
  const [agreed, setAgreed] = useState<boolean[]>(TERMS.map(() => false));
  const { busy, error, run } = useSend();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(guest ? api.startAsGuest : api.signUp, () => openPage("/upload?welcome"));
  }

  return (
    <form className="signup-form" onSubmit={handleSubmit}>
      {TERMS.map((term, index) => (
        <section key={term.title}>
          <label className="inline">
            <input
              type="checkbox"
              required
              checked={agreed[index]}
              onChange={(event) => setAgreed(agreed.with(index, event.target.checked))}
            />
            {term.title} (필수)
          </label>
          <p>{term.body}</p>
        </section>
      ))}
      {error && (
        <p role="alert">
          {error} <a href="/login">로그인 화면으로</a>
        </p>
      )}
      <div className="actions">
        <button type="submit" disabled={busy || agreed.includes(false)}>
          {busy ? "시작하는 중..." : "동의하고 시작하기"}
        </button>
      </div>
    </form>
  );
}
