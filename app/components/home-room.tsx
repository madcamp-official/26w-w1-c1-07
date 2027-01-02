"use client";

import { Suspense, useLayoutEffect, useRef, type ReactNode } from "react";
import { Desk, openDesk } from "@/app/components/desk";
import { TreeClose, openTree } from "@/app/components/tree-close";
import { useLeave } from "@/app/components/use-leave";

// 방 그림(1672×941) 위에서 누를 수 있는 물건. 그림이 바뀌면 이 자리만 고친다.
// center는 눌렀을 때 다가가는 곳이다.
const OBJECTS = [
  {
    id: "window",
    name: "창문 밖 둘러보기",
    href: "/forest",
    center: [528, 330],
    wait: 1050,
    paths: ["M272 612V214C272 -60 784 -60 784 214V612Z"],
  },
  {
    id: "shelf",
    name: "책장에서 지난 일기 보기",
    href: "/diaries",
    center: [1300, 330],
    wait: 750,
    paths: ["M902 2H1670V651H902Z"],
  },
  {
    id: "diary",
    name: "일기 쓰기",
    href: "/?write=1",
    center: [770, 770],
    wait: 0,
    paths: [
      "M712 651L955 654Q970 656 969 690L906 896Q895 909 872 907L604 893L587 928L567 906L580 890Q552 885 552 856Q556 842 575 828L683 668Q692 653 712 651Z",
      "M990 704Q1002 699 1012 708L964 893L950 911L945 875Z",
    ],
  },
  {
    id: "folder",
    name: "서류함",
    href: "/documents",
    center: [1235, 790],
    wait: 750,
    paths: ["M1052 690L1082 685V678L1130 662L1325 680L1345 702L1420 898Q1418 914 1398 915L1075 918Q1055 914 1054 895Z"],
  },
  {
    id: "tree",
    name: "나의 나무",
    href: "/?tree=1",
    center: [350, 500],
    wait: 0,
    paths: ["M202 571C202 519 498 519 498 571V615L477 624L445 781Q350 809 256 781L222 624L202 615Z"],
  },
] as const;
const WIDTH = 1672;
const HEIGHT = 941;

type Props = { plant: ReactNode; notes: ReactNode; treeMenu: ReactNode };

export function HomeRoom({ plant, notes, treeMenu }: Props) {
  const room = useRef<HTMLElement>(null);
  const { leaving, leave } = useLeave();
  const soon = useRef<HTMLDialogElement>(null);
  // 다른 화면에 다녀왔을 때 안내 창이 떠 있지 않게 한다.
  useLayoutEffect(() => {
    const dialog = soon.current;
    return () => dialog?.close();
  }, []);
  const target = OBJECTS.find(({ id }) => id === leaving);

  return (
    <main
      ref={room}
      className="room"
      data-leave={leaving ?? undefined}
      // 커서나 손가락이 있는 곳을 밝게 비춘다.
      onPointerMove={(event) => {
        const area = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty("--mx", `${event.clientX - area.left}px`);
        event.currentTarget.style.setProperty("--my", `${event.clientY - area.top}px`);
        event.currentTarget.dataset.lamp = "";
      }}
      onPointerLeave={(event) => delete event.currentTarget.dataset.lamp}
    >
      <h1 className="unseen">내 방</h1>
      <div
        className="room-view"
        style={
          target && {
            transformOrigin: `${(target.center[0] / WIDTH) * 100}% ${(target.center[1] / HEIGHT) * 100}%`,
          }
        }
      >
        <div className="room-picture" />
        {/* 창문을 누르면 두 짝이 양쪽으로 열리고 바깥이 보인다. */}
        <div className="window" aria-hidden>
          <div className="outside-view" />
          <div className="sash left" />
          <div className="sash right" />
        </div>
        {/* 나무로 다가갈 때 뒤에 남는 흐린 방. 화분은 지운 그림이다. */}
        {plant}
        <div aria-hidden className="falling">
          <i />
          <i />
          <i />
        </div>
        <div className="room-light" />
        <svg className="room-objects" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          {OBJECTS.map(({ id, name, href, wait, paths }) => (
            <a
              key={id}
              href={href}
              aria-label={name}
              data-object={id}
              onClick={(event) => {
                // 새 탭으로 여는 것은 브라우저에 맡긴다.
                if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                event.preventDefault();
                if (id === "diary") openDesk();
                else if (id === "tree") openTree();
                // 서류함은 전면 재개발 중이라 들어가지 않고 안내만 한다.
                else if (id === "folder") soon.current?.showModal();
                else leave(id, href, wait);
              }}
            >
              {/* 나무는 자란 만큼 자리가 달라져서, 잎이 있는 곳까지 넉넉히 누를 수 있게 한다. */}
              {id === "tree" && <ellipse className="reach" cx="350" cy="390" rx="165" ry="190" />}
              {paths.map((path) => (
                <path key={path} d={path} />
              ))}
            </a>
          ))}
        </svg>
      </div>
      {/* 일기장과 나의 나무는 다른 화면이 아니라, 방 안에서 시점만 옮겨 보여 준다(book.css, scenes.css). */}
      <Suspense fallback={null}>
        <Desk notes={notes} />
        <TreeClose>{treeMenu}</TreeClose>
      </Suspense>
      <dialog ref={soon} className="soon" aria-labelledby="soon-title">
        <h2 id="soon-title">아직 개발 중인 기능입니다.</h2>
        <p>서류함을 새로 만들고 있어요. 모은 활동은 그대로 보관되니 걱정하지 마세요.</p>
        <form method="dialog">
          <button>확인</button>
        </form>
      </dialog>
    </main>
  );
}
