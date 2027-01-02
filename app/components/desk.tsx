"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { DiaryWriter } from "@/app/components/diary-writer";
import { calendarDay } from "@/lib/time-rules";

// 주소만 바꾸고 화면은 그대로 둔다. 그래서 내 방을 떠나지 않고 일기장을 펴고 덮는다.
export const openDesk = () => window.history.pushState(null, "", "/?write=1");
const closeDesk = () => window.history.replaceState(null, "", "/");

// 내 방의 책상에 펼친 일기장. 덮어도 쓰던 글은 남아 있다.
export function Desk({ notes }: { notes: ReactNode }) {
  const open = useSearchParams().has("write");
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      // 전체 메뉴 같은 창이 떠 있으면 그 창만 닫히게 한다.
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) closeDesk();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;
  return (
    <div className="desk">
      <button type="button" className="bare desk-away" aria-label="일기장 덮고 내 방 보기" onClick={closeDesk} />
      <DiaryWriter month={Number(calendarDay(new Date()).slice(5, 7))} draft={draft} onDraft={setDraft} notes={notes} />
      <button type="button" className="quiet desk-close" onClick={closeDesk}>
        일기장 덮기
      </button>
    </div>
  );
}
