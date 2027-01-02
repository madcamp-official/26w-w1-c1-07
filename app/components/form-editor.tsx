"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSend } from "@/app/components/use-send";
import { ContactLines } from "@/app/components/contact";
import { DownloadButton } from "@/app/components/download-button";
import { api } from "@/lib/api-client";
import { countChars } from "@/lib/document-rules";
import type { FormField } from "@/lib/forms/forms";

// 양식을 채우는 동안 기다린다.
export function FormProgress() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 3000);
    return () => clearInterval(timer);
  }, [router]);
  return <p role="status">빈칸을 찾아 내용을 채우고 있어요. 몇 분 걸릴 수 있어요.</p>;
}

type ActionsProps = { id: string; failed: boolean; message: string | null };

export function FormActions({ id, failed, message }: ActionsProps) {
  const router = useRouter();
  const { busy, error, run } = useSend();
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      {failed && <p role="alert">{message ?? "양식을 채우지 못했습니다."}</p>}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        {confirming && <span>양식과 채운 내용을 모두 지울까요?</span>}
        <button
          type="button"
          className={confirming ? "danger" : "quiet"}
          disabled={busy}
          onClick={() =>
            confirming
              ? run(
                  () => api.deleteForm(id),
                  () => router.push("/documents/forms"),
                )
              : setConfirming(true)
          }
        >
          삭제
        </button>
        {failed && (
          <button type="button" disabled={busy} onClick={() => run(() => api.retryForm(id))}>
            다시 시도
          </button>
        )}
      </div>
    </>
  );
}

// 채운 내용을 칸마다 확인하고 고친다.
export function FormEditor({ id, fields }: { id: string; fields: FormField[] }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const { busy, error, run } = useSend();
  const contacts = fields.filter(({ contact }) => contact);
  const others = fields.filter(({ contact }) => !contact);
  const changed = fields.filter(({ id, value }) => values[id] !== undefined && values[id] !== value);
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        run(
          () => api.saveForm(id, changed.map((field) => ({ id: field.id, value: values[field.id] }))),
          () => setValues({}),
        );
      }}
    >
      {contacts.length > 0 && (
        <section className="card">
          <strong>이름과 연락처: {contacts.map(({ label }) => label).join(", ")}</strong>
          <p className="hints">내려받을 때 이 브라우저에 저장한 값을 넣습니다.</p>
          <ContactLines />
        </section>
      )}
      {others.map(({ id, label, value, charLimit, problem }) => {
        const now = values[id] ?? value;
        const length = countChars(now);
        const long = value.length > 60 || value.includes("\n") || (charLimit ?? 0) > 60;
        const props = {
          value: now,
          maxLength: 5000,
          readOnly: busy,
          onChange: (event: { target: { value: string } }) =>
            setValues({ ...values, [id]: event.target.value }),
        };
        return (
          <label key={id} className="card">
            <span className="between">
              <strong>{label}</strong>
              {charLimit && (
                <span className={length > charLimit ? "check" : "hints"}>
                  {length} / {charLimit}자
                </span>
              )}
            </span>
            {long ? <textarea rows={(charLimit ?? 0) > 60 || value.length > 200 ? 8 : 4} {...props} /> : <input {...props} />}
            {problem?.split("\n").map((text, i) => (
              <span key={i} className="check">
                확인 필요: {text}
              </span>
            ))}
          </label>
        );
      })}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        {changed.length > 0 ? (
          <button type="submit" disabled={busy}>
            {busy ? "저장하는 중..." : `고친 ${changed.length}칸 저장`}
          </button>
        ) : (
          <DownloadButton url={`/api/forms/${id}/file`} label="채운 양식 내려받기" />
        )}
      </div>
    </form>
  );
}
