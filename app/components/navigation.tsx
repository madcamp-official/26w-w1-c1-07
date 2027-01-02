"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useRef } from "react";
import { MENU } from "@/lib/menu";
import { Icon } from "./ui-icon";

const icons = { "/": "book", "/documents": "folder", "/profile": "user" } as const;

function Navigation() {
  return <Menu path={usePathname()} />;
}

export function Header() {
  return (
    <Suspense fallback={<Menu path="" />}>
      <Navigation />
    </Suspense>
  );
}

function Menu({ path }: { path: string }) {
  const guide = useRef<HTMLDialogElement>(null);
  return (
    <header className="masthead">
      <nav className="wrap" aria-label="주요 메뉴">
        <Link className="logo" href="/">
          <svg width="40" height="42" viewBox="0 0 40 42" aria-hidden="true">
            <path fill="#4f775a" d="M19 35Q20 23 14 17Q2 19 1 5Q18 4 17 16L21 23Q22 19 24 15Q20 4 39 1Q40 18 26 17Q21 24 22 35Z"/>
            <path fill="#82a467" d="M21 30Q24 19 37 21Q34 33 21 30M19 33Q6 35 4 22Q15 20 19 33"/>
          </svg>
          초록
        </Link>
        {MENU.map(({ href, label }) => {
          const active = path === href || path.startsWith(href + "/");
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined}>
              <Icon name={icons[href as keyof typeof icons] ?? "leaf"} />
              {label}
            </Link>
          );
        })}
        <button className="quiet" onClick={() => guide.current?.showModal()}>
          <Icon name="help" /> 사용 안내
        </button>
      </nav>
      <dialog ref={guide} aria-labelledby="guide-title">
        <h2 id="guide-title">일기 사용 안내</h2>
        <p>오늘 한 일을 자유롭게 적고 저장하세요. 지난 일기 아래에서 제안된 활동과 이야기 소재를 확인하고 수집할 수 있어요.</p>
        <form method="dialog" className="actions"><button>닫기</button></form>
      </dialog>
    </header>
  );
}
