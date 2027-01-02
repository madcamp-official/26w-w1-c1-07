"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { HEIGHT, OBJECTS, WIDTH } from "@/app/components/home-room";
import fairy from "@/app/paper/fairy.webp";
import { openPage } from "@/lib/open-page";
import { FAIRY, TOUR } from "@/lib/tour-steps";
import { savePref, useStill } from "@/lib/view-prefs";

// 숲 구경(튜토리얼). 방 그림 위에서 요정이 물건을 하나씩 비추며 소개한다.
// member: 로그인한 사람이면 구경을 마치고 바로 일기를 쓴다. 아니면 시작 화면으로 간다.
export function Tour({ member }: { member: boolean }) {
  const [index, setIndex] = useState(0);
  const still = useStill();
  const step = TOUR[index];
  const last = index === TOUR.length - 1;
  const object = OBJECTS.find(({ id }) => id === step.object);
  const [x, y] = object?.center ?? [WIDTH / 2, HEIGHT / 2];

  const move = (by: number) =>
    setIndex((now) => Math.min(TOUR.length - 1, Math.max(0, now + by)));

  function leave(url: string) {
    savePref("toured", true);
    openPage(member ? url : "/login");
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") move(1);
      if (event.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main
      className="tour"
      data-still={still || undefined}
      // 물건이 왼쪽에 있으면 요정이 오른쪽에 서서 가리지 않는다.
      data-side={object && x < WIDTH * 0.4 ? "right" : "left"}
    >
      <h1 className="unseen">숲 구경하기</h1>
      <div className="tour-scene" aria-hidden>
        <div
          className="tour-stage room"
          style={{ "--x": x / WIDTH, "--y": y / HEIGHT } as React.CSSProperties}
        >
          <div className="room-view">
            <div className="room-picture" />
            <div className="window">
              <div className="outside-view" />
              <div className="sash left" />
              <div className="sash right" />
            </div>
            <div className="room-plant">
              <div className="room-pot" />
            </div>
            <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
              {object && (
                <g key={object.id} className="tour-glow">
                  {object.paths.map((path) => (
                    <path key={path} d={path} />
                  ))}
                </g>
              )}
            </svg>
          </div>
        </div>
      </div>

      {step.note && (
        <aside key={index} className="tour-note" aria-label={step.note.title}>
          <h2>
            <i aria-hidden className={`cutIcon ${step.note.icon}`} />
            {step.note.title}
          </h2>
          {step.note.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </aside>
      )}

      <Image className="tour-fairy" src={fairy} alt="" loading="eager" sizes="(max-width: 700px) 150px, 400px" />

      <section className="tour-talk" aria-label={`요정 ${FAIRY}의 안내`}>
        <div aria-live="polite">
          <p className="tour-place">
            <b>{FAIRY}</b> {step.place}
          </p>
          <p className="tour-says">{step.says}</p>
        </div>
        <div className="tour-buttons">
          <span className="tour-count" aria-label={`${TOUR.length}곳 중 ${index + 1}번째`}>
            {index + 1} / {TOUR.length}
          </span>
          {!last && (
            <button type="button" className="quiet" onClick={() => leave("/")}>
              건너뛰기
            </button>
          )}
          {index > 0 && (
            <button type="button" className="quiet" onClick={() => move(-1)}>
              이전
            </button>
          )}
          {last && member && (
            <button type="button" className="quiet" onClick={() => leave("/upload?welcome")}>
              가진 이력서 먼저 올리기
            </button>
          )}
          <button type="button" onClick={() => (last ? leave("/?write=1") : move(1))}>
            {last ? "첫 일기 쓰기" : "다음"}
          </button>
        </div>
      </section>
    </main>
  );
}
