"use client";

import { useEffect, useRef } from "react";
import { useMood } from "@/lib/mood";
import { savePref, usePref, useStill } from "@/lib/view-prefs";

// 지금의 계절과 시간대를 화면 전체에 알리고, 소리를 켜 두었으면 숲 소리를 들려준다.
export function PaperMood({ page }: { page: string }) {
  const woods = useRef<HTMLAudioElement>(null);
  const turn = useRef<HTMLAudioElement>(null);
  const mood = useMood();
  const still = useStill();
  const sound = usePref("sound");

  useEffect(() => {
    if (!mood) return;
    const root = document.documentElement;
    root.dataset.season = String(mood.season);
    root.dataset.light = String(mood.light);
    root.toggleAttribute("data-still", still);
  }, [mood, still]);

  useEffect(() => {
    const audio = woods.current;
    if (!sound || !audio) return;
    audio.volume = 0.22;
    const play = () => void audio.play().catch(() => {});
    play();
    // 브라우저는 사용자가 화면을 한 번 누른 뒤에야 소리를 허락한다.
    window.addEventListener("pointerdown", play, { once: true });
    return () => {
      window.removeEventListener("pointerdown", play);
      audio.pause();
    };
  }, [sound]);

  useEffect(() => {
    if (!sound || !turn.current) return;
    turn.current.volume = 0.28;
    turn.current.currentTime = 0;
    void turn.current.play().catch(() => {});
  }, [page, sound]);

  return (
    <>
      <audio ref={woods} loop preload="none" src="/choroc/woods.wav" />
      <audio ref={turn} preload="none" src="/choroc/paper.wav" />
    </>
  );
}

// 환경 설정에서 켜고 끄는 화면 설정. 이 브라우저에만 저장된다.
export function ViewSettings() {
  const still = usePref("still");
  const sound = usePref("sound");
  return (
    <fieldset className="card">
      <legend>화면과 소리</legend>
      <label className="inline">
        <input type="checkbox" checked={sound} onChange={(event) => savePref("sound", event.target.checked)} />
        숲 소리와 종이 넘기는 소리 켜기
      </label>
      <label className="inline">
        <input type="checkbox" checked={still} onChange={(event) => savePref("still", event.target.checked)} />
        동작 줄이기
      </label>
      <p className="hints">계절과 낮밤은 지금 날짜와 시각에 맞춰 저절로 바뀝니다.</p>
    </fieldset>
  );
}
