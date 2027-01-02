"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { saveContact } from "@/lib/contact-store";
import { openPage } from "@/lib/open-page";
import { CONSENTS } from "@/lib/terms";
import { TOUR_RESUME, isTouring } from "@/lib/tour-return";
import { usePref } from "@/lib/view-prefs";

// member: 본인 확인을 마친 사람, guest: 게스트, demo: 기록이 채워진 예시 계정
export type SignupKind = "member" | "guest" | "demo";

async function startDemo() {
  const { error, contact } = await api.startAsDemo();
  if (contact) saveContact(contact);
  return error;
}
const START = { member: api.signUp, guest: api.startAsGuest, demo: startDemo };

// guide는 게스트와 예시 계정에만 보여 주는 이용 안내이다.
export function SignupForm({ kind, guide }: { kind: SignupKind; guide?: ReactNode }) {
  const [agreed, setAgreed] = useState<boolean[]>(CONSENTS.map(() => false));
  const { busy, error, run } = useSend();
  const toured = usePref("toured");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // 처음 온 사람은 요정과 숲을 구경하고, 이미 구경했으면 가진 자료부터 올린다. 예시 계정은 방으로 간다.
    // 구경하다가 가입하러 왔으면 하던 자리로 돌아간다.
    const home = kind === "demo" ? "/" : "/upload?welcome";
    const next = isTouring() && kind !== "demo" ? TOUR_RESUME : toured ? home : "/tour";
    run(START[kind], () => openPage(next));
  }

  return (
    <form className="signup-form" onSubmit={handleSubmit}>
      <ul className="consents">
        {guide && (
          <li>
            <span>{kind === "demo" ? "예시 계정" : "게스트"} 이용 안내</span>
            <Details title={`${kind === "demo" ? "예시 계정" : "게스트"} 이용 안내`}>{guide}</Details>
          </li>
        )}
        {CONSENTS.map(({ title, href, lead, rows }, index) => (
          <li key={title}>
            <label>
              <input
                type="checkbox"
                required
                checked={agreed[index]}
                onChange={(event) => setAgreed(agreed.with(index, event.target.checked))}
              />
              {title}
            </label>
            {lead && (
              <Details title={title} href={href}>
                <p>{lead}</p>
                {rows.length > 0 && (
                  <dl>
                    {rows.map(([name, value]) => (
                      <div key={name}>
                        <dt>{name}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </Details>
            )}
          </li>
        ))}
      </ul>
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

// 보기를 누를 때만 상세 내용을 창으로 띄운다. 닫아도 체크한 것은 그대로 남는다.
function Details({ title, href, children }: { title: string; href?: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className="quiet"
        aria-label={`${title} 자세히 보기`}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        보기
      </button>
      <dialog ref={dialog} className="consent-details" aria-label={title}>
        <div className="between">
          <h2>{title}</h2>
          <button type="button" className="quiet" onClick={() => dialog.current?.close()}>
            닫기
          </button>
        </div>
        {children}
        {/* 가입하던 화면이 사라지지 않도록 새 탭에서 연다. */}
        {href && (
          <p>
            <a href={href} target="_blank">
              전문을 새 탭에서 보기
            </a>
          </p>
        )}
      </dialog>
    </>
  );
}
