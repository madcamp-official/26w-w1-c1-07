"use client";

import { useState } from "react";
import { AnalysisPanel } from "@/app/components/analysis-panel";
import { useSend } from "@/app/components/use-send";
import type { AnalysisState } from "@/lib/analysis";
import { api } from "@/lib/api-client";
import { MAX_DIARY_LENGTH } from "@/lib/diary-rules";

type Props = {
  id: string;
  content: string;
  writtenAt: string;
  edited: boolean;
  analysis: AnalysisState | null;
  // 찾은 활동을 다른 자리에 보여 줄 때는 false로 둔다.
  showAnalysis?: boolean;
};

type Mode = "view" | "edit" | "confirmDelete";

export function DiaryItem({ id, content, writtenAt, edited, analysis, showAnalysis = true }: Props) {
  // 지금 보기, 수정, 삭제 확인 중 무엇을 하고 있는지
  const [mode, setMode] = useState<Mode>("view");
  const [draft, setDraft] = useState(content);
  const { busy, error, setError, run } = useSend();

  function open(next: Mode) {
    setDraft(content);
    setError("");
    setMode(next);
  }

  return (
    <li>
      <p className="written-at">
        {writtenAt}
        {edited && " · 수정됨"}
      </p>

      {mode === "edit" ? (
        <textarea
          aria-label={`${writtenAt} 일기 수정`}
          autoFocus
          rows={6}
          maxLength={MAX_DIARY_LENGTH}
          value={draft}
          readOnly={busy}
          onChange={(event) => setDraft(event.target.value)}
        />
      ) : (
        <p className="content">{content}</p>
      )}

      {error && <p role="alert">{error}</p>}

      <div className="actions">
        {mode === "view" && (
          <>
            <button type="button" className="quiet" onClick={() => open("edit")}>
              수정
            </button>
            <button type="button" className="quiet" onClick={() => open("confirmDelete")}>
              삭제
            </button>
          </>
        )}
        {mode === "edit" && (
          <>
            <button type="button" className="quiet" disabled={busy} onClick={() => open("view")}>
              취소
            </button>
            <button
              type="button"
              disabled={busy || draft.trim() === "" || draft === content}
              onClick={() => run(() => api.updateDiary(id, draft), () => setMode("view"))}
            >
              {busy ? "저장하는 중..." : "저장"}
            </button>
          </>
        )}
        {mode === "confirmDelete" && (
          <>
            <span>
              {analysis && analysis.collectedCount > 0
                ? "이 일기에서 수집한 활동도 함께 삭제되며 되돌릴 수 없습니다. 나무의 길이는 그대로입니다. 삭제할까요?"
                : "삭제하면 되돌릴 수 없습니다. 나무의 길이는 그대로입니다. 삭제할까요?"}
            </span>
            <button
              type="button"
              className="quiet"
              autoFocus
              disabled={busy}
              onClick={() => open("view")}
            >
              취소
            </button>
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() => run(() => api.deleteDiary(id))}
            >
              {busy ? "삭제하는 중..." : "삭제"}
            </button>
          </>
        )}
      </div>

      {showAnalysis && mode === "view" && <AnalysisPanel diaryId={id} analysis={analysis} />}
    </li>
  );
}
