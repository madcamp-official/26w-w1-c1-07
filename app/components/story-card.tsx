"use client";

import { Icon } from "./ui-icon";
import { useState } from "react";
import { useSend } from "@/app/components/use-send";
import { MAX_FIELD_LENGTH, type StoryProposal } from "@/lib/activity-rules";
import { api } from "@/lib/api-client";

export function StoryCard({ id, proposal }: { id: string; proposal: StoryProposal }) {
  const [value, setValue] = useState(proposal.value);
  const [open, setOpen] = useState(false);
  const { busy, error, run } = useSend();

  return (
    <section className="proposal" aria-label={`이야기 소재 제안: ${proposal.type}`}>
      <div className="meta">
        <Icon name="bookmark" /> 이야기 소재 제안
        {!open && proposal.source === null && <span className="check">확인 필요 · 고치기에서 근거를 확인하세요</span>}
      </div>
      {open ? (
        <label>
          <span>
            이야기 소재 · {proposal.type}
            {proposal.source === null && (
              <span className="check"> 확인 필요: 일기에서 근거를 찾지 못했어요</span>
            )}
          </span>
          <textarea
            rows={2}
            maxLength={MAX_FIELD_LENGTH}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
          {proposal.quote && <span className="hints">근거: “{proposal.quote}”</span>}
        </label>
      ) : (
        <>
          <p className="written-at">이야기 소재 · {proposal.type}</p>
          <p>{value}</p>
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
        <button
          type="button"
          disabled={busy || value.trim() === ""}
          onClick={() => run(() => api.collectStory(id, value))}
        >
          {busy ? "처리하는 중..." : "수집하기"}
        </button>
      </div>
    </section>
  );
}
