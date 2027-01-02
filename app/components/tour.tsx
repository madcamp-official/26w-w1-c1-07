"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Fairy } from "@/app/components/fairy";
import { HEIGHT, OBJECTS, WIDTH } from "@/app/components/home-room";
import { StartWays } from "@/app/components/start-ways";
import { useTourProfile, type TourField } from "@/app/components/use-tour-profile";
import { openPage } from "@/lib/open-page";
import type { Profile } from "@/lib/profile-rules";
import { TOUR_RESUME, setTouring } from "@/lib/tour-return";
import { FAIRY, TOUR } from "@/lib/tour-steps";
import { savePref, useStill } from "@/lib/view-prefs";

const FIELDS: { field: TourField; label: string; example: string; max: number }[] = [
  { field: "name", label: "이름", example: "예: 김초록", max: 50 },
  { field: "school", label: "학교", example: "예: 초록대학교", max: 100 },
  { field: "major", label: "전공과 학위", example: "예: 컴퓨터공학 학사", max: 300 },
  { field: "job", label: "희망 직무", example: "예: 데이터 분석", max: 100 },
];

// member: 로그인한 사람, resumed: 구경하다가 가입하고 돌아온 사람
// kakao: 서버의 설정을 읽어 만든 카카오 버튼
type Props = { member: boolean; resumed: boolean; profile: Profile | null; kakao: ReactNode };

// 숲 구경(튜토리얼). 방 그림 위에서 요정이 물건을 하나씩 비추며 소개한다.
export function Tour({ member, resumed, profile, kakao }: Props) {
  // 처음부터 로그인한 사람에게는 가입 차례를 빼고, 가입하고 돌아온 사람에게는 번호가 이어지게 남겨 둔다.
  const steps = member && !resumed ? TOUR.filter(({ ask }) => ask !== "join") : TOUR;
  const [index, setIndex] = useState(resumed ? steps.findIndex(({ ask }) => ask === "profile") : 0);
  const [arriving, setArriving] = useState(!resumed);
  const still = useStill();
  const mine = useTourProfile(profile);
  const step = steps[index];
  const last = index === steps.length - 1;
  const joining = step.ask === "join";
  const object = OBJECTS.find(({ id }) => id === step.object);
  const [x, y] = object?.center ?? [WIDTH / 2, HEIGHT / 2];

  function move(by: 1 | -1) {
    let to = index + by;
    if (member && steps[to]?.ask === "join") to += by; // 이미 가입했다.
    if (!steps[to]) return;
    setArriving(false);
    setIndex(to);
    // 가입하러 다른 화면에 다녀와도 하던 자리로 돌아오게 적어 둔다.
    setTouring(!member && steps[to].ask === "join");
  }

  function leave(url: string) {
    savePref("toured", true);
    setTouring(false);
    openPage(member ? url : "/login");
  }

  async function handleProfile(event: FormEvent) {
    event.preventDefault();
    if (await mine.save()) move(1);
  }

  // 화살표 키로도 넘긴다. 무언가를 적는 차례에는 글자 사이를 오가는 키이므로 쓰지 않는다.
  const onKey = useRef<(event: KeyboardEvent) => void>(undefined);
  useEffect(() => {
    onKey.current = (event) => {
      if (step.ask) return;
      if (event.key === "ArrowRight") move(1);
      if (event.key === "ArrowLeft") move(-1);
    };
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey.current?.(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  return (
    <main
      className="tour"
      data-still={still || undefined}
      data-ask={step.ask}
      data-arriving={arriving || undefined}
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
      {joining && (
        <aside className="tour-note start" aria-label="가입과 로그인">
          <StartWays kakao={kakao} next={TOUR_RESUME} newcomer />
        </aside>
      )}
      {step.ask === "profile" && (
        <aside className="tour-note" aria-label="내 정보">
          <h2>
            <i aria-hidden className="cutIcon blossom" />내 정보
          </h2>
          {mine.ready ? (
            <form id="tour-profile" className="tour-form" onSubmit={handleProfile}>
              {FIELDS.map(({ field, label, example, max }) => (
                <label key={field}>
                  {label}
                  <input
                    autoComplete={field === "name" ? "name" : "off"}
                    placeholder={example}
                    maxLength={max}
                    disabled={mine.busy}
                    value={mine.values[field]}
                    onChange={(event) => mine.change(field, event.target.value)}
                  />
                </label>
              ))}
              {mine.error && <p role="alert">{mine.error}</p>}
              <p className="hints">
                모르는 칸은 비워 두어도 돼요. 이름은 이 브라우저에만 저장하고, 나중에 내 정보에서 고칠 수 있어요.
              </p>
            </form>
          ) : (
            <p>지금은 내 정보를 불러오지 못했어요. 나중에 내 정보 화면에서 적어 주세요.</p>
          )}
        </aside>
      )}

      <Fairy
        className="tour-fairy"
        flying={arriving}
        pose={step.pose}
        next={steps[index + 1]?.pose}
        sizes="(max-width: 700px) 150px, 400px"
      />

      <section className="tour-talk" aria-label={`요정 ${FAIRY}의 안내`}>
        <div aria-live="polite">
          <p className="tour-place">
            <b>{FAIRY}</b> {step.place}
          </p>
          <p className="tour-says">{step.says}</p>
        </div>
        <div className="tour-buttons">
          <span className="tour-count" aria-label={`${steps.length}곳 중 ${index + 1}번째`}>
            {index + 1} / {steps.length}
          </span>
          {/* 가입 차례에는 아래 단추를 줄여 방법을 고르는 데 집중하게 한다. */}
          {!last && !joining && (
            <button type="button" className="quiet" onClick={() => leave("/")}>
              건너뛰기
            </button>
          )}
          {index > 0 && (
            <button type="button" className="quiet" disabled={mine.busy} onClick={() => move(-1)}>
              이전
            </button>
          )}
          {last && (
            <button type="button" className="quiet" onClick={() => leave("/upload?welcome")}>
              가진 이력서 먼저 올리기
            </button>
          )}
          {/* 가입 차례에는 위의 쪽지에서 방법을 골라야 다음으로 간다. */}
          {!joining && (
            <button
              key={step.ask ?? "next"}
              type={step.ask === "profile" && mine.ready ? "submit" : "button"}
              form={step.ask === "profile" && mine.ready ? "tour-profile" : undefined}
              disabled={mine.busy}
              onClick={
                step.ask === "profile" && mine.ready
                  ? undefined
                  : () => (last ? leave("/?write=1") : move(1))
              }
            >
              {last ? "첫 일기 쓰기" : mine.busy ? "저장하는 중..." : mine.dirty ? "저장하고 다음" : "다음"}
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
