"use client";

import { useState } from "react";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { PLAN_KINDS, type PlanKind } from "@/lib/plan-rules";

export function PlanForm({ defaultDate }: { defaultDate: string }) {
  const [kind, setKind] = useState<PlanKind>("event");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);
  const { busy, error, run } = useSend();
  return (
    <form
      className="card"
      onSubmit={(event) => {
        event.preventDefault();
        run(
          () => api.addPlan(kind, title, date),
          () => setTitle(""),
        );
      }}
    >
      <div className="row">
        <label>
          종류
          <select value={kind} onChange={(event) => setKind(event.target.value === "goal" ? "goal" : "event")}>
            {Object.entries(PLAN_KINDS).map(([name, label]) => (
              <option key={name} value={name}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          제목
          <input value={title} maxLength={100} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label>
          날짜
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
        <button type="submit" disabled={busy || title.trim() === "" || date === ""}>
          {busy ? "저장하는 중..." : "등록"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

type ItemProps = { id: string; kind: PlanKind; title: string; day: string; dday: string; done: boolean };

export function PlanItem({ id, kind, title, day, dday, done }: ItemProps) {
  const { busy, error, run } = useSend();
  return (
    <li className="between">
      <label className="inline">
        {kind === "goal" && (
          <input
            type="checkbox"
            checked={done}
            disabled={busy}
            onChange={(event) => run(() => api.setPlanDone(id, event.target.checked))}
          />
        )}
        <span>
          <strong>{done ? "이룸" : dday}</strong> {title}{" "}
          <span className="hints">
            {PLAN_KINDS[kind]} · {day}
          </span>
        </span>
      </label>
      {error && <span role="alert">{error}</span>}
      <button
        type="button"
        className="quiet"
        disabled={busy}
        aria-label={`${title} 지우기`}
        onClick={() => run(() => api.deletePlan(id))}
      >
        지우기
      </button>
    </li>
  );
}
