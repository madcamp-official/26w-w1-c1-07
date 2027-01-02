"use client";

import { useState } from "react";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";

type Props = { groupId: string; goals: { id: string; title: string; dday: string | null }[] };

export function GroupGoals({ groupId, goals }: Props) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const { busy, error, run } = useSend();
  return (
    <>
      <ul className="diary-list">
        {goals.map((goal) => (
          <li key={goal.id} className="between">
            <span>
              {goal.dday && <strong>{goal.dday} </strong>}
              {goal.title}
            </span>
            <button
              type="button"
              className="quiet"
              disabled={busy}
              aria-label={`${goal.title} 지우기`}
              onClick={() => run(() => api.deleteGroupGoal(goal.id))}
            >
              지우기
            </button>
          </li>
        ))}
      </ul>
      <form
        className="row"
        onSubmit={(event) => {
          event.preventDefault();
          run(
            () => api.addGroupGoal(groupId, title, date || null),
            () => {
              setTitle("");
              setDate("");
            },
          );
        }}
      >
        <label>
          새 목표
          <input value={title} maxLength={60} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label>
          날짜 (선택)
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
        <button type="submit" disabled={busy || title.trim() === ""}>
          세우기
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
