"use client";

import { Icon } from "./ui-icon";
import { useState, type FormEvent } from "react";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { MAX_DIARY_LENGTH } from "@/lib/diary-rules";

const HINTS = [
  "왜 시작했나요?",
  "내가 맡은 일은?",
  "막힌 점은?",
  "어떻게 풀었나요?",
  "결과는?",
  "무엇을 배웠나요?",
];

export function DiaryForm({ date }: { date: React.ReactNode }) {
  const [content, setContent] = useState("");
  const { busy, error, run } = useSend();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // 화면 전체가 새로 열리는 기본 동작을 막는다.
    // 저장에 성공했을 때만 쓴 글을 비운다.
    run(() => api.createDiary(content), () => setContent(""));
  }

  return (
    <div className="hero">
      <form className="diary-form book" onSubmit={handleSubmit}>
        <section className="page left">
          <div className="meta"><Icon name="sun" /> {date}</div>
          <h1><label htmlFor="content">오늘의 일기</label></h1>
          <ul id="hints" className="hints">
            {HINTS.map((hint) => <li key={hint}>{hint}</li>)}
          </ul>
          <div className="plant" aria-hidden="true" />
        </section>
        <section className="page right">
          <textarea
            id="content"
            aria-describedby="hints"
            placeholder="오늘은 어떤 하루였나요?"
            maxLength={MAX_DIARY_LENGTH}
            value={content}
            readOnly={busy}
            onChange={(event) => setContent(event.target.value)}
          />
          <div className="row">
            <small>{content.length.toLocaleString("ko-KR")} / {MAX_DIARY_LENGTH.toLocaleString("ko-KR")}</small>
            <button type="submit" disabled={busy || content.trim() === ""}>
              <Icon name="pen" /> {busy ? "저장하는 중..." : "일기 저장"}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
        </section>
      </form>
    </div>
  );
}
