"use client";

import { useEffect, useState, type ReactNode } from "react";
import { RadarChart, type RadarLeaf } from "@/app/components/radar-chart";
import { closeTree } from "@/app/components/tree-close";
import { useLeave } from "@/app/components/use-leave";

// 네 모서리의 버튼. 버튼마다 장면이 바뀌는 모습이 다르다(scenes.css의 data-leave).
const CORNERS = [
  { id: "activities", label: "활동 모아보기", href: "/activities", wait: 950, icon: "leaf" },
  { id: "forest", label: "둘러보기", href: "/forest", wait: 1000, icon: "bird" },
  { id: "summary", label: "기록 요약", href: "/tree/summary", wait: 800, icon: "journal" },
  { id: "settings", label: "환경 설정", href: "/settings", wait: 800, icon: "sun" },
] as const;

// about: 레이더 아래에 보일 설명, news: 왼쪽에 붙는 메모, children: 나무 아래의 팻말
type Props = {
  scores: { trait: string; points: number }[];
  leaves: RadarLeaf[];
  about: ReactNode;
  news: ReactNode;
  children: ReactNode;
};

// 나무를 누르면 특성 레이더가 뜨고, 레이더를 누를 때마다 활동의 자리가 나타났다 사라진다.
export function TreeMenu({ scores, leaves, about, news, children }: Props) {
  const { leaving, leave } = useLeave();
  const [view, setView] = useState<"tree" | "radar" | "leaves">("tree");

  // Esc를 누르면 레이더를 먼저 닫고, 그다음에 방으로 물러선다.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (view === "tree") closeTree();
      else setView("tree");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view]);

  return (
    <section className="tree-menu" aria-label="나의 나무" data-leave={leaving ?? undefined} data-view={view}>
      <button type="button" className="bare tree-away" aria-label="물러서서 내 방 보기" onClick={closeTree} />
      {view === "tree" ? (
        <button
          type="button"
          className="tree-button"
          aria-label="내 나무의 특성 보기"
          onClick={() => setView("radar")}
        />
      ) : (
        <div className="tree-radar">
          <button type="button" className="outside" aria-label="나무로 돌아가기" onClick={() => setView("tree")} />
          <button
            type="button"
            className="bare radar-button"
            aria-label={view === "radar" ? "활동의 자리 보기" : "활동의 자리 숨기기"}
            onClick={() => setView(view === "radar" ? "leaves" : "radar")}
          >
            <RadarChart scores={scores} leaves={view === "leaves" ? leaves : []} />
          </button>
          <p className="hints" role="status">
            {view === "radar"
              ? "한 번 더 누르면 활동이 어느 특성에 모였는지 보여요."
              : `잎 하나가 활동 하나예요. 지금 ${leaves.length}개가 놓여 있어요.`}
          </p>
          <div className="radar-about">{about}</div>
        </div>
      )}
      {CORNERS.map(({ id, label, href, wait, icon }) => (
        <a
          key={id}
          href={href}
          className={`corner ${id}`}
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            leave(id, href, wait);
          }}
        >
          <i aria-hidden className={`cutIcon ${icon}`} />
          {label}
        </a>
      ))}
      <button type="button" className="quiet tree-back" onClick={closeTree}>
        한 걸음 물러서기
      </button>
      <div className="tree-news">{news}</div>
      <div className="tree-sign">{children}</div>
      <div className="tree-curtain" aria-hidden />
    </section>
  );
}
