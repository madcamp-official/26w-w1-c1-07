"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LanguageSelect } from "@/app/components/document-form";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import {
  DOC_TYPES,
  DOC_TYPE_NAMES,
  MAX_COMPANIES,
  MAX_POSTING_LENGTH,
  type DocType,
  type Language,
} from "@/lib/document-rules";

type Row = { key: number; company: string; targetJob: string; posting: string };

// 기업마다 회사, 직무, 채용 공고를 적고 문서를 한꺼번에 만든다.
export function CompanyForm({ defaultJob }: { defaultJob: string }) {
  const router = useRouter();
  const [type, setType] = useState<DocType>("essay");
  const [language, setLanguage] = useState<Language>("ko");
  const empty = (key: number): Row => ({ key, company: "", targetJob: defaultJob, posting: "" });
  const [rows, setRows] = useState<Row[]>(() => [empty(0), empty(1)]);
  const { busy, error, run } = useSend();
  const change = (key: number, part: Partial<Row>) =>
    setRows(rows.map((row) => (row.key === key ? { ...row, ...part } : row)));
  const filled = rows.filter(({ company }) => company.trim() !== "");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(
      () =>
        api.createDocs(
          type,
          language,
          filled.map(({ company, targetJob, posting }) => ({
            company,
            targetJob,
            posting: posting.trim() || null,
          })),
        ),
      () => router.push("/documents/papers"),
    );
  }

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <div className="row">
        <label>
          문서
          <select
            value={type}
            disabled={busy}
            onChange={(event) =>
              setType(DOC_TYPE_NAMES.find((name) => name === event.target.value) ?? "essay")
            }
          >
            {DOC_TYPE_NAMES.map((name) => (
              <option key={name} value={name}>
                {DOC_TYPES[name].label}
              </option>
            ))}
          </select>
        </label>
        <LanguageSelect value={language} disabled={busy} onChange={setLanguage} />
      </div>
      {rows.map(({ key, company, targetJob, posting }, i) => (
        <fieldset key={key} className="card" disabled={busy}>
          <legend>{i + 1}번째 기업</legend>
          <div className="row">
            <label>
              회사
              <input
                value={company}
                maxLength={100}
                onChange={(event) => change(key, { company: event.target.value })}
              />
            </label>
            <label>
              직무
              <input
                value={targetJob}
                maxLength={100}
                onChange={(event) => change(key, { targetJob: event.target.value })}
              />
            </label>
            {rows.length > 1 && (
              <button
                type="button"
                className="quiet"
                aria-label={`${i + 1}번째 기업 빼기`}
                onClick={() => setRows(rows.filter((row) => row.key !== key))}
              >
                빼기
              </button>
            )}
          </div>
          <label>
            채용 공고 (선택)
            <textarea
              rows={3}
              value={posting}
              maxLength={MAX_POSTING_LENGTH}
              onChange={(event) => change(key, { posting: event.target.value })}
            />
          </label>
        </fieldset>
      ))}
      {rows.length < MAX_COMPANIES && (
        <button
          type="button"
          className="quiet"
          disabled={busy}
          onClick={() => setRows([...rows, empty(Math.max(...rows.map((row) => row.key)) + 1)])}
        >
          기업 더하기
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <button
        type="submit"
        disabled={busy || filled.length === 0 || filled.some((row) => row.targetJob.trim() === "")}
      >
        {busy ? "시작하는 중..." : `${filled.length}곳의 문서 만들기`}
      </button>
    </form>
  );
}
