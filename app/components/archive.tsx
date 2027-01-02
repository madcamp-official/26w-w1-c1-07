"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { HolderLabel, MonitorScreen } from "@/app/components/archive-art";
import { CarriedFolder } from "@/app/components/hand";
import { useLeave } from "@/app/components/use-leave";
import { isCarrying, putDown } from "@/lib/carry";
import { isStill } from "@/lib/view-prefs";

// 서류첩을 내려놓기까지 걸리는 시간. archive.css의 움직임과 같아야 한다.
const ARRIVE = 2600;

const OBJECTS = [
  {
    id: "monitor",
    label: "활동 지원",
    name: "활동 지원: 추천 활동과 지원 현황 보기",
    href: "/plans/activities",
    origin: "25.9% 57%",
    path: "M272 398H668Q690 398 690 420V672Q690 694 668 694H506L512 758H560Q570 758 570 768T560 778H380Q370 778 370 768T380 758H428L434 694H272Q250 694 250 672V420Q250 398 272 398Z",
  },
  {
    id: "holder",
    label: "내 서류",
    name: "내 서류: 만든 서류 보기와 새로 만들기",
    href: "/documents/papers",
    origin: "70.7% 66%",
    path: "M990 556V498H1056V462H1252V512H1310V556H1334Q1344 556 1344 566L1336 770Q1335 780 1325 780H975Q965 780 964 770L956 566Q956 556 966 556Z",
  },
] as const;

// 나무 속 서가. 누를 수 있는 것은 모니터와 서류꽂이뿐이다.
export function Archive() {
  const scene = useRef<HTMLElement>(null);
  const { leaving, leave } = useLeave();
  const target = OBJECTS.find(({ id }) => id === leaving);

  // 화면을 그리기 전에 정해, 검은 장면이 끊기지 않고 이어지게 한다.
  useLayoutEffect(() => {
    const element = scene.current;
    if (!element || !isCarrying() || isStill()) return;
    element.dataset.arrive = "";
    const timer = setTimeout(stop, ARRIVE);
    function stop() {
      putDown();
      delete element?.dataset.arrive;
    }
    return () => {
      clearTimeout(timer);
      delete element.dataset.arrive;
    };
  }, []);

  return (
    <>
      <main
        ref={scene}
        className="room archive"
        data-leave={leaving ?? undefined}
        // 움직이는 동안 화면을 누르면 건너뛴다.
        onPointerDown={() => {
          putDown();
          delete scene.current?.dataset.arrive;
        }}
      >
        <h1 className="unseen">서가</h1>
        <div className="room-view" style={target && { transformOrigin: target.origin }}>
          <div className="archive-back" aria-hidden>
            <div className="archive-outside" />
            <div className="archive-wall" />
          </div>
          <div className="archive-lamp" aria-hidden />
          <div className="archive-things">
            <div className="archive-desk" />
            <MonitorScreen />
            <div className="paper-peek" />
            <div className="archive-holder" />
            <HolderLabel />
            <CarriedFolder />
          </div>
          <svg className="room-objects" viewBox="0 0 1672 941">
            {OBJECTS.map(({ id, name, href, path }) => (
              <a
                key={id}
                href={href}
                aria-label={name}
                data-object={id}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  leave(id, href, 650);
                }}
              >
                <path d={path} />
              </a>
            ))}
          </svg>
        </div>
        <div className="curtain" aria-hidden />
      </main>
      {/* 좁은 화면에서만 보인다. */}
      <nav className="archive-names" aria-label="서가">
        {OBJECTS.map(({ id, label, href }) => (
          <Link key={id} className="button-link" href={href}>
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
