"use client";

import Link from "next/link";
import { useState } from "react";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import type { DocStatus } from "@/lib/document-rules";

const STATUS: Record<DocStatus, string> = {
  planning: "질문 준비 중",
  asking: "답변을 기다리는 중",
  writing: "쓰는 중",
  done: "완성",
  failed: "만들지 못함",
};

type Props = { id: string; title: string; createdAt: string; status: DocStatus; outdated: boolean; needsCheck: boolean };

export function DocListItem({ id, title, createdAt, status, outdated, needsCheck }: Props) {
  const [confirming, setConfirming] = useState(false);
  const { busy, error, run } = useSend();
  return (
    <li className="paper-slot">
      <Link className="paper-sheet" href={`/documents/${id}`}>
        <h3>{title}</h3>
        {status === "done" && outdated && <p className="check">고친 활동이 있습니다. 열어서 동기화해 주세요.</p>}
        {status === "done" && needsCheck && <p className="check">확인이 필요한 문장이 있습니다.</p>}
        <p className="written-at">
          {STATUS[status]}
          <br />
          {createdAt}
        </p>
      </Link>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        {confirming ? (
          <>
            <span>삭제하면 되돌릴 수 없습니다. 삭제할까요?</span>
            <button
              type="button"
              className="quiet"
              disabled={busy}
              onClick={() => setConfirming(false)}
            >
              취소
            </button>
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() => run(() => api.deleteDoc(id))}
            >
              삭제
            </button>
          </>
        ) : (
          <button type="button" className="quiet" onClick={() => setConfirming(true)}>
            삭제
          </button>
        )}
      </div>
    </li>
  );
}
