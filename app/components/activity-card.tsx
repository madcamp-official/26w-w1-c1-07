"use client";

import { Icon } from "./ui-icon";
import { useState } from "react";
import { useSend } from "@/app/components/use-send";
import {
  FIELD_LABELS,
  FIELD_NAMES,
  MAX_FIELD_LENGTH,
  formatPeriod,
  type ActivityProposal,
  type FieldName,
} from "@/lib/activity-rules";
import { api } from "@/lib/api-client";

type Row = { key: string; field: FieldName; value: string; quote: string | null; check: boolean };

// AI가 채운 칸과 비어 있는 칸을 모두 입력 칸으로 만든다.
function toRows(proposal: ActivityProposal): Row[] {
  return FIELD_NAMES.flatMap((field): Row[] => {
    const found = proposal.fields.filter((item) => item.field === field);
    if (found.length === 0) return [{ key: field, field, value: "", quote: null, check: false }];
    return found.map((item, index) => ({
      key: `${field}-${index}`,
      field,
      value: item.value,
      quote: item.quote,
      check: item.source === null,
    }));
  });
}

export function ActivityCard({ id, proposal }: { id: string; proposal: ActivityProposal }) {
  const [title, setTitle] = useState(proposal.title);
  const [periodStart, setPeriodStart] = useState(proposal.periodStart ?? "");
  const [periodEnd, setPeriodEnd] = useState(proposal.periodEnd ?? "");
  const [ongoing, setOngoing] = useState(proposal.ongoing);
  const [skills, setSkills] = useState(proposal.skills.join(", "));
  const [rows, setRows] = useState(() => toRows(proposal));
  const { busy, error, run } = useSend();
  const [open, setOpen] = useState(false);
  const summary = rows
    .filter((row) => (row.field === "action" || row.field === "result") && row.value.trim() !== "")
    .map((row) => row.value.trim())
    .join(" · ");

  function collect() {
    run(() =>
      api.collectActivity(id, {
        title,
        periodStart: periodStart.trim() || null,
        periodEnd: ongoing ? null : periodEnd.trim() || null,
        ongoing,
        skills: skills.split(",").map((skill) => skill.trim()).filter(Boolean),
        fields: rows
          .filter((row) => row.value.trim() !== "")
          .map(({ field, value }) => ({ field, value: value.trim() })),
      }),
    );
  }

  return (
    <section className="proposal" aria-label={`활동 제안: ${proposal.title}`}>
      <div className="meta">
        <Icon name="leaf" /> 활동 제안
        {!open && rows.some((row) => row.check) && <span className="check">확인 필요 · 고치기에서 근거를 확인하세요</span>}
      </div>
      {proposal.unsure && <p className="check">활동인지 애매해요. 직접 판단해 주세요.</p>}
      {open ? (
        <>
          <label>
            활동 이름
            <input value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <div className="period">
            <label>
              시작
              <input
                value={periodStart}
                placeholder="예: 2026-10-05"
                onChange={(event) => setPeriodStart(event.target.value)}
              />
            </label>
            <label>
              끝
              <input
                value={ongoing ? "" : periodEnd}
                disabled={ongoing}
                placeholder={ongoing ? "진행 중" : "예: 2026-11"}
                onChange={(event) => setPeriodEnd(event.target.value)}
              />
            </label>
            <label className="inline">
              <input
                type="checkbox"
                checked={ongoing}
                onChange={(event) => setOngoing(event.target.checked)}
              />
              진행 중
            </label>
          </div>
          {rows.map((row) => (
            <label key={row.key}>
              <span>
                {FIELD_LABELS[row.field]}
                {row.check && <span className="check"> 확인 필요: 일기에서 근거를 찾지 못했어요</span>}
              </span>
              <textarea
                rows={2}
                maxLength={MAX_FIELD_LENGTH}
                value={row.value}
                placeholder="비워 두어도 됩니다"
                onChange={(event) =>
                  setRows(
                    rows.map((item) =>
                      item.key === row.key ? { ...item, value: event.target.value } : item,
                    ),
                  )
                }
              />
              {row.quote && <span className="hints">근거: “{row.quote}”</span>}
            </label>
          ))}
          <label>
            기술 (쉼표로 구분)
            <input value={skills} onChange={(event) => setSkills(event.target.value)} />
          </label>
        </>
      ) : (
        <>
          <h3>{title}</h3>
          <p className="written-at">
            {formatPeriod({ periodStart: periodStart || null, periodEnd: periodEnd || null, ongoing })}
          </p>
          <p>{summary}</p>
        </>
      )}

      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button
          type="button"
          className="quiet"
          disabled={busy}
          onClick={() => run(() => api.dismissProposal(id))}
        >
          수집하지 않기
        </button>
        <button type="button" className="quiet" aria-expanded={open} disabled={busy} onClick={() => setOpen(!open)}>
          {open ? "접기" : "고치기"}
        </button>
        <button type="button" disabled={busy || title.trim() === ""} onClick={collect}>
          {busy ? "처리하는 중..." : "수집하기"}
        </button>
      </div>
    </section>
  );
}
