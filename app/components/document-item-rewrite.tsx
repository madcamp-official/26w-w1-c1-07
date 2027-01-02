"use client";

import { useState } from "react";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";

type Props = {
  itemId: string;
  edited: boolean;
  outdated: boolean;
  choices: { id: string; title: string }[];
};

// 활동을 고쳤으면 다시 쓰기를 권하고, 대표 활동이면 다른 활동으로 바꿀 수 있게 한다.
export function DocItemRewrite({ itemId, edited, outdated, choices }: Props) {
  const [mode, setMode] = useState<"closed" | "rewrite" | "swap">("closed");
  const [activityId, setActivityId] = useState("");
  const { busy, error, run } = useSend();
  if (!outdated && choices.length === 0) return null;

  return (
    <div className="item-rewrite">
      {outdated && <p className="check">이 글을 쓴 뒤에 활동을 고쳤습니다.</p>}
      {mode === "swap" && (
        <label>
          새로 쓸 활동
          <select value={activityId} onChange={(event) => setActivityId(event.target.value)}>
            <option value="">활동을 골라 주세요</option>
            {choices.map(({ id, title }) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </label>
      )}
      {mode !== "closed" && (
        <p>지금 글은 새 글로 바뀝니다.{edited && " 직접 고친 내용도 사라집니다."}</p>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        {mode === "closed" ? (
          <>
            {outdated && (
              <button type="button" className="quiet" onClick={() => setMode("rewrite")}>
                고친 활동으로 다시 쓰기
              </button>
            )}
            {choices.length > 0 && (
              <button type="button" className="quiet" onClick={() => setMode("swap")}>
                다른 활동으로 바꾸기
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              className="quiet"
              disabled={busy}
              onClick={() => setMode("closed")}
            >
              취소
            </button>
            <button
              type="button"
              disabled={busy || (mode === "swap" && activityId === "")}
              onClick={() =>
                run(() => api.rewriteDocItem(itemId, mode === "swap" ? activityId : null))
              }
            >
              {busy ? "시작하는 중..." : mode === "swap" ? "바꾸기" : "다시 쓰기"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
