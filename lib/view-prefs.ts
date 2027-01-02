"use client";

import { useSyncExternalStore } from "react";

// 이 브라우저에만 저장하는 화면 설정: 동작 줄이기(still), 소리(sound), 숲 구경을 마쳤는지(toured)
const KEYS = { still: "choroc_still", sound: "choroc_sound", toured: "choroc_toured" } as const;
type Pref = keyof typeof KEYS;
const listeners = new Set<() => void>();
const REDUCED = "(prefers-reduced-motion: reduce)";

function read(name: Pref) {
  try {
    return localStorage.getItem(KEYS[name]) === "1";
  } catch {
    return false; // 저장소를 막아 둔 브라우저
  }
}

function subscribe(listener: () => void) {
  const media = window.matchMedia(REDUCED);
  listeners.add(listener);
  window.addEventListener("storage", listener);
  media.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
    media.removeEventListener("change", listener);
  };
}

export function savePref(name: Pref, on: boolean) {
  try {
    localStorage.setItem(KEYS[name], on ? "1" : "0");
  } catch {
    // 저장하지 못하면 바뀌지 않은 것으로 둔다.
  }
  listeners.forEach((listener) => listener());
}

export const usePref = (name: Pref) => useSyncExternalStore(subscribe, () => read(name), () => false);

// 움직임을 줄여야 하는지. 이 서비스의 설정이나 컴퓨터의 설정 중 하나라도 켜져 있으면 줄인다.
export const isStill = () => read("still") || window.matchMedia(REDUCED).matches;
export const useStill = () => useSyncExternalStore(subscribe, isStill, () => false);
