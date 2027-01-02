"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";

// AI가 일하는 동안 3초마다 새 결과가 있는지 확인한다.
export function DocProgress({ status }: { status: "planning" | "writing" }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 3000);
    return () => clearInterval(timer);
  }, [router]);

  return (
    <p role="status">
      {status === "planning"
        ? "모은 활동을 살펴보고 질문을 준비하고 있어요."
        : "문서를 쓰고 사실을 확인하고 있어요. 몇 분 걸릴 수 있으니 다른 일을 하셔도 괜찮아요."}
    </p>
  );
}

export function DocRetry({ id, message }: { id: string; message: string }) {
  const { busy, error, run } = useSend();
  return (
    <div className="document-item">
      <p>{message}</p>
      {error && <p role="alert">{error}</p>}
      <button type="button" disabled={busy} onClick={() => run(() => api.retryDoc(id))}>
        {busy ? "시작하는 중..." : "다시 시도"}
      </button>
    </div>
  );
}
