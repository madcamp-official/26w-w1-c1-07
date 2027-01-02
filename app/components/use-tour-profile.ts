"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { saveContact, useContact } from "@/lib/contact-store";
import { EMPTY_CONTACT, type Profile } from "@/lib/profile-rules";

type Draft = { name: string; school: string; major: string; job: string };
export type TourField = keyof Draft;

// 숲 구경에서 적는 내 정보. 이름은 이 브라우저에만, 학력과 희망 직무는 계정에 저장한다.
// profile이 null이면 읽지 못한 것이다. 덮어쓰지 않도록 적을 수 없게 한다.
export function useTourProfile(profile: Profile | null) {
  const contact = useContact();
  const [saved, setSaved] = useState(profile);
  const [draft, setDraft] = useState<Partial<Draft>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const school = saved?.entries.find(({ kind }) => kind === "education");
  const values: Draft = {
    name: contact?.name ?? "",
    school: school?.title ?? "",
    major: school?.detail ?? "",
    job: saved?.targetJob ?? "",
    ...draft,
  };

  const change = (field: TourField, value: string) => setDraft({ ...draft, [field]: value });

  // 저장했거나 바뀐 것이 없으면 true를 돌려준다.
  async function save(): Promise<boolean> {
    if (!saved || Object.keys(draft).length === 0) return true;
    const title = values.school.trim();
    const detail = values.major.trim();
    if (!title && detail) {
      setError("학교 이름도 함께 적어 주세요.");
      return false;
    }
    setBusy(true);
    setError("");
    // 첫 번째 학력만 고치고, 전에 적은 다른 이력은 그대로 둔다.
    const others = saved.entries.filter((entry) => entry !== school);
    const entry = { kind: "education" as const, periodStart: null, periodEnd: null, ...school, title, detail };
    const next = { targetJob: values.job.trim(), entries: title ? [entry, ...others] : others };
    const failure =
      (await api.saveProfile(next)) ??
      (draft.name === undefined || saveContact({ ...(contact ?? EMPTY_CONTACT), name: draft.name })
        ? null
        : "이 브라우저에는 이름을 저장할 수 없습니다. 이름 칸을 비우고 넘어가 주세요.");
    setBusy(false);
    if (failure) {
      setError(failure);
      return false;
    }
    setSaved(next);
    setDraft({});
    return true;
  }

  return { ready: saved !== null, values, change, save, busy, error, dirty: Object.keys(draft).length > 0 };
}
