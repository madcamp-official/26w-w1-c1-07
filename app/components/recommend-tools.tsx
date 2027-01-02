"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { MAX_PROMPT_LENGTH, type Recommendation } from "@/lib/plan-rules";

export function RecommendForm({ prompt, running }: { prompt: string; running: boolean }) {
  const router = useRouter();
  const [text, setText] = useState(prompt);
  const { busy, error, run } = useSend();
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => router.refresh(), 3000);
    return () => clearInterval(timer);
  }, [running, router]);
  return (
    <form
      className="card"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => api.recommend(text));
      }}
    >
      <label className="stack">
        원하는 활동
        <textarea
          rows={3}
          value={text}
          maxLength={MAX_PROMPT_LENGTH}
          placeholder="예: 데이터 분석을 팀으로 해 볼 수 있고, 방학에 할 수 있는 활동"
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <p className="hints">
        여기에 쓴 글과 희망 직무로 웹을 검색합니다. 이름이나 연락처는 쓰지 말아 주세요.
      </p>
      {error && <p role="alert">{error}</p>}
      {running && <p role="status">웹에서 활동을 찾고 있어요. 1~2분쯤 걸려요.</p>}
      <div className="actions">
        <button type="submit" disabled={busy || running || text.trim() === ""}>
          {running ? "찾는 중..." : "추천받기"}
        </button>
      </div>
    </form>
  );
}

type ItemProps = { recommendation: Recommendation; deadline: string | null; saved: boolean };

export function RecommendItem({ recommendation, deadline, saved }: ItemProps) {
  const { title, organizer, url, reason } = recommendation;
  const { busy, error, run } = useSend();
  return (
    <li>
      <h3>
        <a href={url} target="_blank" rel="noopener noreferrer">
          {title}
        </a>
      </h3>
      <p className="written-at">
        {[organizer, deadline ?? "마감일은 사이트에서 확인해 주세요", new URL(url).hostname]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <p>{reason}</p>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button
          type="button"
          className="quiet"
          disabled={busy || saved}
          onClick={() =>
            run(() =>
              api.addApplication({
                title,
                organizer,
                url,
                deadline: recommendation.deadline,
                status: "interested",
                note: "",
              }),
            )
          }
        >
          {saved ? "담았어요" : "지원 관리에 담기"}
        </button>
      </div>
    </li>
  );
}
