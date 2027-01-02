"use client";

import { useState } from "react";
import { DocItemDraft } from "@/app/components/document-item-draft";
import { DocItemRewrite } from "@/app/components/document-item-rewrite";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import {
  MAX_DOC_CONTENT_LENGTH,
  countChars,
  getItemText,
  getParagraphs,
  type DocItem,
} from "@/lib/document-rules";

type Props = {
  item: DocItem;
  title: string;
  // 이 항목의 활동 대신 쓸 수 있는 활동. 대표 활동에만 있다.
  choices?: { id: string; title: string }[];
};

export function DocItemView({ item, title, choices = [] }: Props) {
  const text = getItemText(item);
  const [draft, setDraft] = useState<string | null>(null); // null이면 보기, 글이 있으면 수정 중
  const { busy, error, setError, run } = useSend();
  const length = countChars(draft ?? text);
  const problems = item.content === null ? item.sentences.filter((s) => s.problem) : [];

  return (
    <section className="document-item" aria-labelledby={`item-${item.id}`}>
      <header>
        <h3 id={`item-${item.id}`}>
          {title}
          {item.period && <span className="hints"> {item.period}</span>}
        </h3>
        <span className={length > item.charLimit ? "check" : "hints"}>
          {length} / {item.charLimit}자
        </span>
      </header>

      {draft !== null ? (
        <textarea
          aria-label={`${item.title} 수정`}
          autoFocus
          rows={12}
          maxLength={MAX_DOC_CONTENT_LENGTH}
          value={draft}
          readOnly={busy}
          onChange={(event) => setDraft(event.target.value)}
        />
      ) : (
        <div className="text">
          {getParagraphs(item).map(({ label, sentences }, index) => (
            <p key={index}>
              {label && <strong>{label} </strong>}
              {sentences.map((sentence, i) => (
                <span key={i}>
                  {i > 0 && " "}
                  {sentence.problem ? <mark>{sentence.text}</mark> : sentence.text}
                </span>
              ))}
            </p>
          ))}
        </div>
      )}

      {draft === null && problems.length > 0 && (
        <ul className="evidence check">
          {problems.map((sentence, index) => (
            <li key={index}>
              확인 필요: “{sentence.text}” {sentence.problem}
            </li>
          ))}
        </ul>
      )}

      {draft === null && item.content === null && item.sentences.length > 0 && (
        <details>
          <summary>문장별 근거 보기</summary>
          <ol className="evidence">
            {item.sentences.map((sentence, index) => (
              <li key={index}>
                {sentence.text}
                {sentence.sources.map((source, i) => (
                  <p key={i} className="hints">
                    {source.label}: {source.text}
                  </p>
                ))}
              </li>
            ))}
          </ol>
        </details>
      )}
      {draft === null && item.content !== null && <p className="hints">직접 고친 글입니다.</p>}

      {draft === null && item.draft && <DocItemDraft item={item} draft={item.draft} />}
      {draft === null && !item.draft && (
        <DocItemRewrite
          itemId={item.id}
          edited={item.content !== null}
          outdated={item.outdated}
          choices={choices}
        />
      )}

      {error && <p role="alert">{error}</p>}
      <div className="actions">
        {draft === null ? (
          <>
            {item.content !== null && item.sentences.length > 0 && (
              <button
                type="button"
                className="quiet"
                disabled={busy}
                onClick={() => run(() => api.updateDocItem(item.id, null))}
              >
                AI가 쓴 글로 되돌리기
              </button>
            )}
            <button type="button" className="quiet" disabled={busy} onClick={() => setDraft(text)}>
              수정
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="quiet"
              disabled={busy}
              onClick={() => {
                setError("");
                setDraft(null);
              }}
            >
              취소
            </button>
            <button
              type="button"
              disabled={busy || draft.trim() === "" || draft === text}
              onClick={() =>
                run(
                  () => api.updateDocItem(item.id, draft),
                  () => setDraft(null),
                )
              }
            >
              {busy ? "저장하는 중..." : "저장"}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
