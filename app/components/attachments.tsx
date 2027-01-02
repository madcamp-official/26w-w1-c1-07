"use client";

import { useRef } from "react";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { ACCEPT, FORMATS, type FileFormat } from "@/lib/files/formats";

type Props = { diaryId: string; files: { id: string; name: string; format: FileFormat }[]; max: number };

export function Attachments({ diaryId, files, max }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const { busy, error, run } = useSend();
  return (
    <section className="card">
      <h2>첨부</h2>
      <ul className="diary-list">
        {files.map(({ id, name, format }) => (
          <li key={id} className="between">
            <a href={`/api/attachments/${id}`} download>
              {name} ({FORMATS[format].label})
            </a>
            <button
              type="button"
              className="quiet"
              disabled={busy}
              aria-label={`${name} 빼기`}
              onClick={() => run(() => api.deleteAttachment(id))}
            >
              빼기
            </button>
          </li>
        ))}
      </ul>
      {files.length < max ? (
        <label>
          사진이나 파일 붙이기 (8MB까지, {max}개까지){" "}
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              run(() => api.addAttachment(diaryId, file));
              if (input.current) input.current.value = "";
            }}
          />
        </label>
      ) : (
        <p className="hints">{max}개까지 붙일 수 있습니다.</p>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
