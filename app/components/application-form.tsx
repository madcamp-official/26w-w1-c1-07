"use client";

import { useState } from "react";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { APPLICATION_STATUS, type ApplicationInput, type ApplicationStatus } from "@/lib/plan-rules";

const EMPTY: ApplicationInput = {
  title: "",
  organizer: "",
  url: null,
  deadline: null,
  status: "interested",
  note: "",
};
const STATUSES = Object.keys(APPLICATION_STATUS) as ApplicationStatus[];

type Props = { id?: string; application?: ApplicationInput; onClose: () => void };

function ApplicationForm({ id, application = EMPTY, onClose }: Props) {
  const [values, setValues] = useState(application);
  const { busy, error, run } = useSend();
  const change = (part: Partial<ApplicationInput>) => setValues({ ...values, ...part });
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => (id ? api.updateApplication(id, values) : api.addApplication(values)), onClose);
      }}
    >
      <div className="row">
        <label>
          활동 이름
          <input value={values.title} maxLength={200} onChange={(event) => change({ title: event.target.value })} />
        </label>
        <label>
          주최
          <input
            value={values.organizer}
            maxLength={100}
            onChange={(event) => change({ organizer: event.target.value })}
          />
        </label>
        <label>
          마감일
          <input
            type="date"
            value={values.deadline ?? ""}
            onChange={(event) => change({ deadline: event.target.value || null })}
          />
        </label>
        <label>
          상태
          <select
            value={values.status}
            onChange={(event) =>
              change({ status: STATUSES.find((name) => name === event.target.value) ?? "interested" })
            }
          >
            {STATUSES.map((name) => (
              <option key={name} value={name}>
                {APPLICATION_STATUS[name]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        웹 주소
        <input
          type="url"
          value={values.url ?? ""}
          placeholder="https://"
          onChange={(event) => change({ url: event.target.value.trim() || null })}
        />
      </label>
      <label>
        메모
        <textarea
          rows={2}
          value={values.note}
          maxLength={1000}
          onChange={(event) => change({ note: event.target.value })}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button type="button" className="quiet" disabled={busy} onClick={onClose}>
          취소
        </button>
        <button type="submit" disabled={busy || values.title.trim() === ""}>
          {busy ? "저장하는 중..." : "저장"}
        </button>
      </div>
    </form>
  );
}

export function NewApplication() {
  const [open, setOpen] = useState(false);
  return open ? (
    <div className="card">
      <ApplicationForm onClose={() => setOpen(false)} />
    </div>
  ) : (
    <button type="button" className="quiet" onClick={() => setOpen(true)}>
      지원 내역 직접 추가
    </button>
  );
}

type ItemProps = { id: string; application: ApplicationInput; deadline: string | null };

export function ApplicationItem({ id, application, deadline }: ItemProps) {
  const [mode, setMode] = useState<"view" | "edit" | "confirm">("view");
  const { busy, error, run } = useSend();
  const { title, organizer, url, status, note } = application;
  if (mode === "edit") {
    return (
      <li>
        <ApplicationForm id={id} application={application} onClose={() => setMode("view")} />
      </li>
    );
  }
  return (
    <li>
      <h3>
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer">
            {title}
          </a>
        ) : (
          title
        )}
      </h3>
      <p className="written-at">
        {[APPLICATION_STATUS[status], organizer, deadline].filter(Boolean).join(" · ")}
      </p>
      {note && <p className="text">{note}</p>}
      {status === "accepted" && (
        <p className="hints">합격을 축하해요. 활동을 시작하면 일기에 남겨 주세요.</p>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button
          type="button"
          className={mode === "confirm" ? "danger" : "quiet"}
          disabled={busy}
          onBlur={() => setMode("view")}
          onClick={() => (mode === "confirm" ? run(() => api.deleteApplication(id)) : setMode("confirm"))}
        >
          {mode === "confirm" ? "정말 삭제" : "삭제"}
        </button>
        <button type="button" className="quiet" disabled={busy} onClick={() => setMode("edit")}>
          고치기
        </button>
      </div>
    </li>
  );
}
