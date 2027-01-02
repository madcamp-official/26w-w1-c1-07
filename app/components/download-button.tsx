"use client";

import { useState } from "react";
import { downloadFile } from "@/lib/api-client";
import { useContact } from "@/lib/contact-store";
import { EMPTY_CONTACT } from "@/lib/profile-rules";

// 이 브라우저에 있는 이름과 연락처를 함께 보내 파일을 받는다.
export function DownloadButton({ url, label }: { url: string; label: string }) {
  const contact = useContact();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        disabled={busy || contact === null}
        onClick={async () => {
          setBusy(true);
          setError(await downloadFile(url, contact ?? EMPTY_CONTACT));
          setBusy(false);
        }}
      >
        {busy ? "만드는 중..." : label}
      </button>
      {error && <span role="alert">{error}</span>}
    </>
  );
}
