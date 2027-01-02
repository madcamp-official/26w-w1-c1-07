"use client";

import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { ENTRY_KINDS, formatEntryPeriod, type Profile } from "@/lib/profile-rules";

// 이력서에서 찾은 이력. 확인하면 내 정보에 더한다.
export function ProfileProposal({ id, data }: { id: string; data: Pick<Profile, "entries"> }) {
  const { busy, error, run } = useSend();
  return (
    <section className="proposal" aria-label="내 정보 제안">
      <h3>내 정보에 넣을 내용</h3>
      <dl>
        {data.entries.map((entry, i) => (
          <div key={i}>
            <dt>{ENTRY_KINDS[entry.kind].label}</dt>
            <dd>
              {[entry.title, entry.detail, formatEntryPeriod(entry)].filter(Boolean).join(" · ")}
            </dd>
          </div>
        ))}
      </dl>
      <p className="hints">내 정보에 없는 이력만 더합니다. 이름과 연락처는 가져오지 않으니 내 정보에서 직접 써 주세요.</p>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button type="button" className="quiet" disabled={busy} onClick={() => run(() => api.dismissProposal(id))}>
          넣지 않기
        </button>
        <button type="button" disabled={busy} onClick={() => run(() => api.collectProfile(id))}>
          {busy ? "처리하는 중..." : "내 정보에 넣기"}
        </button>
      </div>
    </section>
  );
}
