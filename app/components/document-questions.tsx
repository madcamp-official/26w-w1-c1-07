"use client";

import { useState, type FormEvent } from "react";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { MAX_DOC_ANSWER_LENGTH, type DocQuestion } from "@/lib/document-rules";

export function DocQuestions({ id, questions }: { id: string; questions: DocQuestion[] }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const { busy, error, run } = useSend();
  const answered = Object.values(answers).filter((answer) => answer.trim() !== "").length;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(() =>
      api.answerDoc(
        id,
        questions.map((question) => ({ id: question.id, answer: answers[question.id] ?? "" })),
      ),
    );
  }

  return (
    <form className="document-questions" onSubmit={handleSubmit}>
      {questions.length > 0 && (
        <p>
          답하고 싶은 질문에만 답해 주세요. 답은 모은 활동에도 저장되어 다음에 다시 묻지 않아요.
        </p>
      )}
      {questions.map((question) => (
        <div key={question.id} className="document-item">
          <label>
            <span className="hints">
              {question.itemTitle}
              {question.activityTitle && ` · ${question.activityTitle}`}
            </span>
            {question.question}
            <textarea
              rows={3}
              maxLength={MAX_DOC_ANSWER_LENGTH}
              value={answers[question.id] ?? ""}
              placeholder="비워 두면 건너뜁니다"
              readOnly={busy}
              onChange={(event) => setAnswers({ ...answers, [question.id]: event.target.value })}
            />
          </label>
          {question.diary && (
            <details>
              <summary>그때 쓴 일기 보기</summary>
              <p className="text">{question.diary}</p>
            </details>
          )}
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy}>
        {busy
          ? "보내는 중..."
          : questions.length === 0
            ? "문서 쓰기"
            : answered === 0
              ? "모두 건너뛰고 쓰기"
              : `${answered}개 답하고 쓰기`}
      </button>
    </form>
  );
}
