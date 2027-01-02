"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { forgetContact, saveContact, useContact } from "@/lib/contact-store";
import { CONTACT_NAMES, EMPTY_CONTACT, type Contact } from "@/lib/profile-rules";

const FIELDS = {
  name: { label: "이름", type: "text", maxLength: 50, placeholder: "" },
  email: { label: "이메일", type: "email", maxLength: 200, placeholder: "" },
  phone: { label: "전화번호", type: "tel", maxLength: 30, placeholder: "" },
  link: { label: "링크 (선택)", type: "url", maxLength: 300, placeholder: "https://" },
} as const;

// 이름과 연락처를 이 브라우저에만 저장한다.
export function ContactForm() {
  const saved = useContact();
  const [draft, setDraft] = useState<Contact | null>(null);
  const [message, setMessage] = useState("");
  const contact = draft ?? saved ?? EMPTY_CONTACT;
  return (
    <form
      className="profile-form"
      onSubmit={(event) => {
        event.preventDefault();
        const ok = saveContact(contact);
        if (ok) setDraft(null);
        setMessage(ok ? "이 브라우저에 저장했습니다." : "이 브라우저에는 저장할 수 없습니다. 시크릿 모드인지 확인해 주세요.");
      }}
    >
      <fieldset disabled={saved === null}>
        <legend>이름과 연락처</legend>
        <p className="hints">
          초록의 서버에 저장하지 않고 이 브라우저에만 둡니다. 문서를 내려받을 때 파일에 넣습니다. 다른
          기기에서는 다시 써야 하고, 로그아웃하면 지워집니다.
        </p>
        {CONTACT_NAMES.map((name) => {
          const { label, ...props } = FIELDS[name];
          return (
            <label key={name}>
              {label}
              <input
                {...props}
                pattern={name === "phone" ? "[\\d\\s\\(\\)+\\-]*" : name === "link" ? "https?://\\S+" : undefined}
                value={contact[name]}
                onChange={(event) => {
                  setDraft({ ...contact, [name]: event.target.value });
                  setMessage("");
                }}
              />
            </label>
          );
        })}
      </fieldset>
      {message && <p role="status">{message}</p>}
      <button type="submit" disabled={saved === null}>
        이 브라우저에 저장
      </button>
    </form>
  );
}

// 문서 화면에 보이는 이름과 연락처
export function ContactLines() {
  const contact = useContact();
  if (!contact) return null;
  const lines = CONTACT_NAMES.map((name) => contact[name]).filter(Boolean);
  return (
    <>
      {lines.length > 0 && (
        <ul className="facts">
          {lines.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      )}
      <p>
        {!contact.name && <span className="check">확인 필요: 이름이 비어 있습니다. </span>}
        <Link href="/profile">내 정보 고치기</Link>
      </p>
    </>
  );
}

// 로그인 화면이 열리면 앞사람이 남긴 이름과 연락처를 지운다. 여럿이 쓰는 컴퓨터를 위한 것이다.
export function ForgetContact() {
  useEffect(forgetContact, []);
  return null;
}
