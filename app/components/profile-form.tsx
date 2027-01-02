"use client";

import { useState, type FormEvent } from "react";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import {
  ENTRY_KINDS,
  ENTRY_KIND_NAMES,
  type EntryKind,
  type Profile,
  type ProfileEntry,
} from "@/lib/profile-rules";

// key는 줄을 지우거나 더해도 React가 같은 줄을 알아보게 하는 번호다.
type Row = ProfileEntry & { key: number };

export function ProfileForm({ profile }: { profile: Profile }) {
  const [targetJob, setTargetJob] = useState(profile.targetJob);
  const [rows, setRows] = useState<Row[]>(profile.entries.map((entry, key) => ({ ...entry, key })));
  const [nextKey, setNextKey] = useState(rows.length);
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useSend();

  function addRow(kind: EntryKind) {
    setRows([...rows, { key: nextKey, kind, title: "", detail: "", periodStart: null, periodEnd: null }]);
    setNextKey(nextKey + 1);
    setSaved(false);
  }

  function changeRow(key: number, change: Partial<ProfileEntry>) {
    setRows(rows.map((row) => (row.key === key ? { ...row, ...change } : row)));
    setSaved(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const entries = ENTRY_KIND_NAMES.flatMap((kind) =>
      rows
        .filter((row) => row.kind === kind)
        .map(({ title, detail, periodStart, periodEnd }) => ({
          kind,
          title,
          detail,
          periodStart,
          periodEnd,
        })),
    );
    run(
      () => api.saveProfile({ targetJob, entries }),
      () => setSaved(true),
    );
  }

  return (
    <form className="profile-form" onSubmit={handleSubmit}>
      <fieldset disabled={busy}>
        <legend>희망 직무</legend>
        <label>
          희망 직무
          <input
            value={targetJob}
            maxLength={100}
            placeholder="예: 데이터 분석"
            onChange={(event) => {
              setTargetJob(event.target.value);
              setSaved(false);
            }}
          />
        </label>
      </fieldset>

      {ENTRY_KIND_NAMES.map((kind) => {
        const { label, title, detail, range } = ENTRY_KINDS[kind];
        return (
          <fieldset key={kind} disabled={busy}>
            <legend>{label}</legend>
            {rows
              .filter((row) => row.kind === kind)
              .map((row) => (
                <div key={row.key} className="profile-entry">
                  <label>
                    {title}
                    <input
                      required
                      maxLength={100}
                      value={row.title}
                      onChange={(event) => changeRow(row.key, { title: event.target.value })}
                    />
                  </label>
                  <label>
                    {detail}
                    <input
                      maxLength={300}
                      value={row.detail}
                      onChange={(event) => changeRow(row.key, { detail: event.target.value })}
                    />
                  </label>
                  <label>
                    {range ? "시작" : "날짜"}
                    <input
                      value={row.periodStart ?? ""}
                      placeholder="예: 2023-03"
                      onChange={(event) =>
                        changeRow(row.key, { periodStart: event.target.value.trim() || null })
                      }
                    />
                  </label>
                  {range && (
                    <label>
                      끝
                      <input
                        value={row.periodEnd ?? ""}
                        placeholder="비워 두면 현재"
                        onChange={(event) =>
                          changeRow(row.key, { periodEnd: event.target.value.trim() || null })
                        }
                      />
                    </label>
                  )}
                  <div className="actions">
                    <button
                      type="button"
                      className="quiet"
                      aria-label={`${label} ${row.title || "빈 줄"} 빼기`}
                      onClick={() => {
                        setRows(rows.filter((item) => item.key !== row.key));
                        setSaved(false);
                      }}
                    >
                      빼기
                    </button>
                  </div>
                </div>
              ))}
            <button type="button" className="quiet" onClick={() => addRow(kind)}>
              {label} 추가
            </button>
          </fieldset>
        );
      })}

      {error && <p role="alert">{error}</p>}
      {saved && !busy && <p role="status">저장했습니다.</p>}
      <button type="submit" disabled={busy}>
        {busy ? "저장하는 중..." : "저장"}
      </button>
    </form>
  );
}
