"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { isStill } from "@/lib/view-prefs";

// 장면 전환을 보여 준 뒤에 다음 화면으로 간다. leaving은 지금 보여 줄 전환의 이름이다.
export function useLeave() {
  const router = useRouter();
  const [leaving, setLeaving] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Next.js가 지난 화면을 숨겨 두므로, 돌아왔을 때 확대된 채로 있지 않게 되돌린다.
  useLayoutEffect(
    () => () => {
      clearTimeout(timer.current);
      timer.current = undefined;
      setLeaving(null);
    },
    [],
  );

  function leave(name: string, href: string, wait: number) {
    if (timer.current) return;
    if (isStill()) return router.push(href);
    router.prefetch(href);
    setLeaving(name);
    timer.current = setTimeout(() => router.push(href), wait);
  }
  return { leaving, leave };
}
