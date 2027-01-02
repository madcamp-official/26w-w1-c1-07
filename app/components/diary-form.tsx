"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { api } from "@/lib/api-client";
import { MAX_DIARY_LENGTH } from "@/lib/diary-rules";
import { calendarDay, formatDay } from "@/lib/time-rules";

// 누르면 일기에 한 줄씩 들어가는 항목. 활동 기록을 채우는 데 필요한 내용이다.
const PROMPTS = ["언제, 누구와", "내가 한 일", "그렇게 한 이유", "막힌 점과 해결", "결과와 숫자", "배운 점"];

const subscribe = () => () => {};
const readToday = () => formatDay(calendarDay(new Date()));

type Props = { content: string; onChange: (text: string) => void; onSaved: (id: string) => void };

export function DiaryForm({ content, onChange, onSaved }: Props) {
  const area = useRef<HTMLTextAreaElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // 날짜는 사용자의 브라우저에서만 안다.
  const today = useSyncExternalStore(subscribe, readToday, () => "");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // 화면 전체가 새로 열리는 기본 동작을 막는다.
    setBusy(true);
    setError("");
    const result = await api.createDiary(content);
    setBusy(false);
    // 저장하지 못하면 책을 덮지 않고 쓴 글을 그대로 둔다.
    if (result.error !== null) return setError(result.error);
    onSaved(result.id);
  }

  function addPrompt(prompt: string) {
    const text = content.trimEnd();
    const next = `${text}${text ? "\n" : ""}${prompt}: `;
    if (next.length > MAX_DIARY_LENGTH) return;
    onChange(next);
    // 글이 바뀐 뒤에 맨 끝으로 간다.
    requestAnimationFrame(() => {
      const field = area.current;
      field?.focus({ preventScroll: true });
      field?.setSelectionRange(next.length, next.length);
      if (field) field.scrollTop = field.scrollHeight;
    });
  }

  return (
    <form className="diary-form" onSubmit={handleSubmit}>
      <p className="book-date">{today}</p>
      <label htmlFor="content">오늘은 어떤 하루였나요?</label>
      <div className="prompts" role="group" aria-label="누르면 일기에 들어가는 항목">
        {PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="bare prompt"
            disabled={busy || content.includes(`${prompt}:`)}
            onClick={() => addPrompt(prompt)}
          >
            {prompt}
          </button>
        ))}
      </div>
      <textarea
        ref={area}
        id="content"
        placeholder="한 줄만 써도 괜찮아요. 자세히 쓸수록 이력서와 포트폴리오에 쓸 내용이 많아져요."
        maxLength={MAX_DIARY_LENGTH}
        value={content}
        readOnly={busy}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && <p role="alert">{error}</p>}
      <div className="between">
        <small>
          {content.length.toLocaleString("ko-KR")} / {MAX_DIARY_LENGTH.toLocaleString("ko-KR")}
        </small>
        <button type="submit" disabled={busy || content.trim() === ""}>
          {busy ? "저장하는 중..." : "일기 저장"}
        </button>
      </div>
    </form>
  );
}
