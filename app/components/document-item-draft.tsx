"use client";

import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { getParagraphs, type DocItem, type DocSentence } from "@/lib/document-rules";

// 활동을 동기화해 새로 쓴 글. 위에 있는 지금 글과 비교하고 고른다. 달라진 문장만 칠한다.
export function DocItemDraft({ item, draft }: { item: DocItem; draft: DocSentence[] }) {
  const { busy, error, run } = useSend();
  const now = getParagraphs(item)
    .flatMap(({ sentences }) => sentences.map(({ text }) => text))
    .join("\n");
  const next = draft.map(({ text }) => text).join("\n");
  const removed = item.content === null ? item.sentences.filter(({ text }) => !next.includes(text)) : [];
  return (
    <section className="proposal" aria-label={`${item.title} 미리 보기`}>
      <h4>고친 활동을 반영한 글</h4>
      <div className="text">
        {getParagraphs({ kind: item.kind, content: null, sentences: draft }).map((paragraph, i) => (
          <p key={i}>
            {paragraph.label && <strong>{paragraph.label} </strong>}
            {paragraph.sentences.map(({ text }, j) => (
              <span key={j}>
                {j > 0 && " "}
                {now.includes(text) ? text : <ins>{text}</ins>}
              </span>
            ))}
          </p>
        ))}
      </div>
      {removed.map(({ text }, i) => (
        <p key={i} className="hints">
          빠지는 문장: <del>{text}</del>
        </p>
      ))}
      {draft
        .filter(({ problem }) => problem)
        .map(({ text, problem }, i) => (
          <p key={i} className="check">
            확인 필요: “{text}” {problem}
          </p>
        ))}
      {item.content !== null && (
        <p className="hints">직접 고친 글을 바탕으로 썼습니다. 반영한 뒤에는 되돌릴 수 없습니다.</p>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button type="button" className="quiet" disabled={busy} onClick={() => run(() => api.dismissDraft(item.id))}>
          그대로 두기
        </button>
        <button type="button" disabled={busy} onClick={() => run(() => api.applyDraft(item.id))}>
          {busy ? "저장하는 중..." : "반영하기"}
        </button>
      </div>
    </section>
  );
}
