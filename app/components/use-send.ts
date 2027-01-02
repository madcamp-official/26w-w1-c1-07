"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

// 요청을 보내고, 성공하면 서버에서 새 화면을 받아 온다.
export function useSend() {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  // 새 화면이 도착할 때까지 refreshing이 true가 된다.
  const [refreshing, startRefresh] = useTransition();

  async function run(request: () => Promise<string | null>, onSuccess?: () => void) {
    setSending(true);
    setError("");
    const failure = await request();
    setSending(false);
    if (failure) {
      setError(failure);
      return;
    }
    // 새 화면과 onSuccess의 변경을 한 번에 보여 줘, 이전 내용이 잠깐 비치지 않게 한다.
    startRefresh(() => {
      router.refresh();
      onSuccess?.();
    });
  }

  return { busy: sending || refreshing, error, setError, run };
}
