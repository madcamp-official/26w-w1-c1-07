"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import {
  DOC_TYPES,
  DOC_TYPE_NAMES,
  LANGUAGES,
  MAX_POSTING_LENGTH,
  type DocType,
  type Language,
} from "@/lib/document-rules";

// 내 정보에 적어 둔 희망 직무를 처음부터 채워 둔다.
export function DocForm({ defaultJob }: { defaultJob: string }) {
  const [type, setType] = useState<DocType>("resume");
  const [language, setLanguage] = useState<Language>("ko");
  const [posting, setPosting] = useState("");
  const [targetJob, setTargetJob] = useState(defaultJob);
  const [company, setCompany] = useState("");
  const router = useRouter();
  const { busy, error, run } = useSend();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let id = "";
    run(
      async () => {
        const result = await api.createDoc({
          type,
          language,
          targetJob,
          company: company.trim() || null,
          posting: posting.trim() || null,
        });
        if (result.error === null) id = result.id;
        return result.error;
      },
      () => {
        setCompany("");
        setPosting("");
        // 질문에 바로 답할 수 있게 새 서류를 연다.
        router.push(`/documents/${id}`);
      },
    );
  }

  return (
    <form className="document-form" onSubmit={handleSubmit}>
      <fieldset className="document-types" disabled={busy}>
        <legend>만들 문서</legend>
        {DOC_TYPE_NAMES.map((name) => (
          <label key={name}>
            <input
              type="radio"
              name="type"
              value={name}
              checked={type === name}
              onChange={() => setType(name)}
            />
            <span>
              {DOC_TYPES[name].label}
              <span className="hints">{DOC_TYPES[name].about}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <LanguageSelect value={language} disabled={busy} onChange={setLanguage} />
      <label>
        희망 직무
        <input
          value={targetJob}
          maxLength={100}
          placeholder="예: 데이터 분석"
          readOnly={busy}
          onChange={(event) => setTargetJob(event.target.value)}
        />
      </label>
      <label>
        지원 회사 (선택)
        <input
          value={company}
          maxLength={100}
          readOnly={busy}
          onChange={(event) => setCompany(event.target.value)}
        />
      </label>
      <label>
        채용 공고 (선택)
        <textarea
          rows={4}
          value={posting}
          maxLength={MAX_POSTING_LENGTH}
          placeholder="공고의 업무와 자격 요건을 붙여 넣으면 어울리는 활동을 먼저 골라요."
          readOnly={busy}
          onChange={(event) => setPosting(event.target.value)}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy || targetJob.trim() === ""}>
        {busy ? "시작하는 중..." : "만들기"}
      </button>
    </form>
  );
}

type LanguageProps = { value: Language; disabled: boolean; onChange: (value: Language) => void };

export function LanguageSelect({ value, disabled, onChange }: LanguageProps) {
  return (
    <label>
      언어
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value === "en" ? "en" : "ko")}
      >
        {Object.entries(LANGUAGES).map(([name, label]) => (
          <option key={name} value={name}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
