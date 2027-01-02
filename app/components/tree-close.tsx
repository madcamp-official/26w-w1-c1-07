"use client";

import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

// 주소만 바꾸고 화면은 그대로 둔다. 그래서 내 방을 떠나지 않고 나무로 다가간다.
export const openTree = () => window.history.pushState(null, "", "/?tree=1");
export const closeTree = () => window.history.replaceState(null, "", "/");

// 나무 바로 앞에서 보이는 것들. 방과 나무가 다가오는 모습은 scenes.css에 있다.
export function TreeClose({ children }: { children: ReactNode }) {
  return useSearchParams().has("tree") ? <div className="tree-close">{children}</div> : null;
}
