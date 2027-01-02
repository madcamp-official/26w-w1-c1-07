"use client";

import { useState } from "react";
import { useSend } from "@/app/components/use-send";
import { MAX_FIELD_LENGTH, type StoryProposal } from "@/lib/activity-rules";
import { api } from "@/lib/api-client";

export function StoryCard({ id, proposal }: { id: string; proposal: StoryProposal }) {
  const [value, setValue] = useState(proposal.value);
  // 근거를 찾지 못했으면 놓치지 않도록 처음부터 펼친다.
  const [open, setOpen] = useState(proposal.source === null);
  const { busy, error, run } = useSend();

  return (
    <section className="proposal" aria-label={`이야기 소재 제안: ${proposal.type}`}>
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
        <button type="button" className="quiet" disabled={busy} onClick={() => setOpen(!open)}>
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
