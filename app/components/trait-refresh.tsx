"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";

// 특성을 정하는 중이면 기다리고, 정하지 못한 활동이 있으면 다시 시도하게 한다.
export function TraitRefresh({ waiting, running }: { waiting: number; running: boolean }) {
  const router = useRouter();
  const { busy, error, run } = useSend();
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => router.refresh(), 3000);
    return () => clearInterval(timer);
  }, [running, router]);

  if (running) return <p role="status">활동의 특성을 정하고 있어요.</p>;
  if (waiting === 0) return null;
  return (
    <div className="card">
      <p>아직 특성을 정하지 못한 활동이 {waiting}개 있습니다.</p>
      {error && <p role="alert">{error}</p>}
      <button type="button" className="quiet" disabled={busy} onClick={() => run(api.refreshTraits)}>
        특성 정하기
      </button>
    </div>
  );
}
