"use client";

import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import type { Trait } from "@/lib/tree-rules";

// 문서를 만든 뒤에 고친 활동이 있으면, 바뀐 내용을 먼저 보여 달라고 할 수 있다.
export function DocSync({ id, count }: { id: string; count: number }) {
  const { busy, error, run } = useSend();
  return (
    <div className="card">
      <p>이 문서를 만든 뒤에 고친 활동이 있습니다. {count}개 항목에 쓰였어요.</p>
      <p className="hints">새 글을 먼저 보여 드리고, 반영하기를 누르기 전에는 지금 글을 바꾸지 않습니다.</p>
      {error && <p role="alert">{error}</p>}
      <button type="button" disabled={busy} onClick={() => run(() => api.syncDoc(id))}>
        {busy ? "시작하는 중..." : "동기화 미리 보기"}
      </button>
    </div>
  );
}

type KeywordsProps = {
  id: string;
  chosen: string[];
  suggestions: { trait: Trait; activities: string[] }[];
};

// 활동이 많이 모인 특성을 이력서의 핵심 역량으로 권한다. 사용자가 고른 것만 들어간다.
export function DocKeywords({ id, chosen, suggestions }: KeywordsProps) {
  const { busy, error, run } = useSend();
  return (
    <fieldset className="card" disabled={busy}>
      <legend>이력서에 넣을 핵심 역량</legend>
      {suggestions.map(({ trait, activities }) => (
        <label key={trait} className="inline">
          <input
            type="checkbox"
            checked={chosen.includes(trait)}
            onChange={(event) =>
              run(() =>
                api.setKeywords(
                  id,
                  event.target.checked ? [...chosen, trait] : chosen.filter((name) => name !== trait),
                ),
              )
            }
          />
          <span>
            {trait} <span className="hints">근거: {activities.join(", ")}</span>
          </span>
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
    </fieldset>
  );
}
