"use client";

import { useRef, useState } from "react";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { ACCEPT } from "@/lib/files/formats";

// 파일을 여러 개 골라도 한 번에 하나씩 보낸다. 하나가 실패해도 나머지는 계속 보낸다.
export function UploadForm() {
  const input = useRef<HTMLInputElement>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const { busy, run } = useSend();

  function send(files: File[]) {
    setFailed([]);
    run(async () => {
      for (const file of files) {
        const error = await api.uploadFile(file);
        if (error) setFailed((list) => [...list, `${file.name}: ${error}`]);
      }
      return null;
    });
    if (input.current) input.current.value = "";
  }

  return (
    <div
      className="card"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        if (!busy) send(Array.from(event.dataTransfer.files));
      }}
    >
      <label className="stack">
        <strong>파일을 여기에 놓거나 골라 주세요</strong>
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPT}
          disabled={busy}
          onChange={(event) => send(Array.from(event.target.files ?? []))}
        />
      </label>
      <p className="hints">
        워드, 한글(HWP, HWPX), PDF, 사진. 파일 하나에 8MB까지. 내용을 읽은 뒤 원본은 삭제합니다.
      </p>
      {busy && <p role="status">파일을 올리는 중...</p>}
      {failed.map((text) => (
        <p key={text} role="alert">
          {text}
        </p>
      ))}
    </div>
  );
}
