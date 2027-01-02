"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useRef } from "react";
import { MENU } from "@/lib/menu";
import { PaperMood } from "./paper-mood";

const symbols: Record<string, string> = {
  "/": "house", "/?write=1": "journal", "/diaries": "bookcase",
  "/upload": "upload", "/activities": "leaf", "/documents": "folder", "/?tree=1": "tree",
  "/forest": "bird", "/profile": "blossom", "/plans": "tabs", "/settings": "sun",
};
const items = [
  { href: "/", label: "내 방" },
  ...MENU,
  { href: "/settings", label: "설정" },
];
const primary = ["/","/?write=1","/activities","/documents","/?tree=1","/profile"];

export function PaperNav() {
  const search = useSearchParams();
  const pathname = usePathname();
  // 일기 쓰기와 나의 나무는 내 방 안에서 보이므로 주소의 뒷부분으로 구분한다.
  const close = ["write", "tree"].find((name) => search.has(name));
  const path = pathname === "/" && close ? `/?${close}=1` : pathname;
  const list = useRef<HTMLDialogElement>(null);
  // 로그인하지 않고도 여는 화면에는 메뉴를 보이지 않는다.
  if (["/login", "/signup", "/terms", "/privacy", "/tour"].includes(path)) return null;
  function tab({href,label}: {href:string;label:string}) {
    const active = href === path || path.startsWith(href+"/") || (href === "/?tree=1" && path.startsWith("/tree/"));
    return <Link key={href} href={href} aria-current={active ? "page" : undefined}
      onClick={() => list.current?.close()}>
      <i aria-hidden className={"cutIcon "+(symbols[href] || "leaf")} />{label}
    </Link>;
  }
  return (
    <nav className="paperNav" aria-label="주요 메뉴">
      <Link className="brand" href="/"><i aria-hidden className="cutIcon leaf" />choroc</Link>
      {items.filter(({href})=>primary.includes(href)).map(tab)}
      <PaperMood page={path} />
      <button className="quiet menuToggle" aria-haspopup="dialog" onClick={()=>list.current?.showModal()}>
        <i aria-hidden className="cutIcon tabs" />전체 메뉴
      </button>
      <dialog ref={list} aria-label="전체 메뉴">
        <div className="between"><h2>전체 메뉴</h2><button className="quiet" onClick={()=>list.current?.close()}>닫기 ×</button></div>
        <div className="paperGrid">{items.map(tab)}</div>
      </dialog>
    </nav>
  );
}
