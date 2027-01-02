"use client";

import { useRef, useState, type FormEvent } from "react";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";

export function FormUpload({ defaultJob }: { defaultJob: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [targetJob, setTargetJob] = useState(defaultJob);
  const [company, setCompany] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const { busy, error, run } = useSend();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    run(
      () => api.createForm(file, targetJob, company),
      () => {
        setFile(null);
        if (input.current) input.current.value = "";
      },
    );
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <label className="stack">
        양식 파일 (워드, 한글 HWPX)
        <input
          ref={input}
          type="file"
          accept=".docx,.hwpx,.hwp"
          disabled={busy}
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
      </label>
      <div className="row">
        <label>
          희망 직무
          <input value={targetJob} maxLength={100} onChange={(event) => setTargetJob(event.target.value)} />
        </label>
        <label>
          지원 회사 (선택)
          <input value={company} maxLength={100} onChange={(event) => setCompany(event.target.value)} />
        </label>
        <button type="submit" disabled={busy || !file || targetJob.trim() === ""}>
          {busy ? "올리는 중..." : "내용 채우기"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
