"use client";

import { useSyncExternalStore } from "react";
import { CONTACT_NAMES, EMPTY_CONTACT, type Contact } from "@/lib/profile-rules";

// 이름과 연락처는 서버에 저장하지 않고 이 브라우저에만 둔다.
// 문서를 내려받을 때만 서버에 보내고, 서버는 파일을 만든 뒤 남기지 않는다.
const KEY = "choroc_contact";
const listeners = new Set<() => void>();
let cache: { raw: string | null; contact: Contact } = { raw: null, contact: EMPTY_CONTACT };

function read(): Contact {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // 저장소를 막아 둔 브라우저에서는 빈 값으로 둔다.
  }
  if (raw !== cache.raw) {
    let found: Record<string, unknown> = {};
    try {
      found = JSON.parse(raw ?? "{}") ?? {};
    } catch {
      // 망가진 값은 버린다.
    }
    const text = (name: keyof Contact) => (typeof found[name] === "string" ? found[name] : "");
    cache = {
      raw,
      contact: { name: text("name"), email: text("email"), phone: text("phone"), link: text("link") },
    };
  }
  return cache.contact;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener); // 다른 탭에서 바꾼 것도 반영한다.
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

// 저장하지 못하면 false를 돌려준다.
export function saveContact(contact: Contact) {
  const trimmed = Object.fromEntries(CONTACT_NAMES.map((name) => [name, contact[name].trim()]));
  try {
    localStorage.setItem(KEY, JSON.stringify(trimmed));
  } catch {
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

export function forgetContact() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // 저장소를 막아 두었으면 지울 것도 없다.
  }
  listeners.forEach((listener) => listener());
}

// 서버가 먼저 그린 화면에서는 null이고, 브라우저에서 열리면 저장한 값이 된다.
export const useContact = () => useSyncExternalStore<Contact | null>(subscribe, read, () => null);
