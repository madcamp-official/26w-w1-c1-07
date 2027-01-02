"use client";

import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { openPage } from "@/lib/open-page";

// 개발할 때만 보이는 버튼
export function DevLogin() {
  const { busy, error, run } = useSend();
  return (
    <>
      <button
        type="button"
        className="quiet"
        disabled={busy}
        onClick={() => run(api.loginForDev, () => openPage("/"))}
      >
        시험용 사용자로 로그인 (개발용)
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
