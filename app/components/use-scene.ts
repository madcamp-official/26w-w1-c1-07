"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useMood, type Mood } from "@/lib/mood";
import { useStill } from "@/lib/view-prefs";
import type { Scene } from "@/lib/three/scenes";

type Scenes = typeof import("@/lib/three/scenes");

// 상자에 3D 장면을 띄운다. data나 계절, 시간대가 바뀌면 장면을 다시 만든다.
// 3D를 쓸 수 없으면 failed가 true가 되고, 그때는 화면마다 평면 그림을 보여 준다.
export function useScene<S extends Scene>(
  data: unknown,
  start: (scenes: Scenes, box: HTMLElement, base: { mood: Mood; still: boolean }) => S,
) {
  const box = useRef<HTMLDivElement>(null);
  const scene = useRef<S | null>(null);
  const [failed, setFailed] = useState(false);
  const mood = useMood();
  const still = useStill();
  const key = JSON.stringify(data);
  const begin = useEffectEvent((scenes: Scenes) => {
    if (!box.current || !mood) return;
    scene.current = start(scenes, box.current, { mood, still });
  });

  useEffect(() => {
    if (!mood || failed) return;
    let left = false;
    // 3D 도구는 커서 필요한 화면에서만 받는다.
    import("@/lib/three/scenes")
      .then((scenes) => {
        if (!left) begin(scenes);
      })
      .catch(() => setFailed(true));
    return () => {
      left = true;
      scene.current?.stop();
      scene.current = null;
    };
  }, [key, mood, still, failed]);

  return { box, scene, failed };
}
