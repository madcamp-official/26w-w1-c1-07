"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DiaryForm } from "@/app/components/diary-form";
import { OpenBook, type BookPhase } from "@/app/components/open-book";
import { isStill } from "@/lib/view-prefs";

const CLOSE_TIME = 850;
const SHELVE_TIME = 1000;

type Props = { month: number; draft?: string; onDraft?: (text: string) => void; notes: ReactNode };

// 일기를 쓰는 책. 저장하면 책이 닫히고 책장으로 날아간 뒤 책장 화면으로 간다.
export function DiaryWriter({ month, draft, onDraft, notes }: Props) {
  const router = useRouter();
  const [ownDraft, setOwnDraft] = useState("");
  const [phase, setPhase] = useState<BookPhase>("open");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const change = onDraft ?? setOwnDraft;

  // 지난 화면은 숨겨진 채 남으므로, 떠날 때 펼친 상태로 되돌린다.
  useLayoutEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      setPhase("open");
    },
    [],
  );

  // 책이 다 펼쳐지면 바로 쓸 수 있게 한다. 휴대폰에서는 자판이 갑자기 올라오므로 하지 않는다.
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const timer = setTimeout(
      () => box.current?.querySelector("textarea")?.focus({ preventScroll: true }),
      isStill() ? 0 : 1300,
    );
    return () => clearTimeout(timer);
  }, []);

  function shelve(id: string) {
    const go = () => {
      change("");
      router.replace(`/diaries?saved=${id}`);
      // 나무의 길이처럼 일기로 달라지는 내용도 새로 받는다. 먼저 받으면 책이 닫히기 전에 화면이 바뀐다.
      router.refresh();
    };
    if (isStill()) return go();
    setPhase("closing");
    timers.current = [
      setTimeout(() => setPhase("shelving"), CLOSE_TIME),
      setTimeout(go, CLOSE_TIME + SHELVE_TIME),
    ];
  }

  return (
    <div ref={box} className="writer" inert={phase !== "open"}>
      <OpenBook
        month={month}
        label="오늘의 일기장"
        phase={phase}
        left={<div className="notes">{notes}</div>}
        right={<DiaryForm content={draft ?? ownDraft} onChange={change} onSaved={shelve} />}
      />
    </div>
  );
}
