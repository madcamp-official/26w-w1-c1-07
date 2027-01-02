"use client";

import { useRouter } from "next/navigation";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { CHEERS, type CheerKind } from "@/lib/forest-rules";

type Props = {
  id: string;
  isFriend: boolean;
  sent: CheerKind[];
};

// 다른 사람의 나무에 할 수 있는 일: 응원하고, 둘러보기에서 뺀다.
export function TreeActions({ id, isFriend, sent }: Props) {
  const router = useRouter();
  const { busy, error, run } = useSend();
  return (
    <>
      <section className="card" aria-label="응원">
        <div className="row">
          {(Object.keys(CHEERS) as CheerKind[]).map((kind) => (
            <button
              key={kind}
              type="button"
              disabled={busy || sent.includes(kind)}
              onClick={() => run(() => api.cheer(id, kind))}
            >
              {sent.includes(kind) ? `오늘 ${CHEERS[kind]} 줌` : `${CHEERS[kind]} 주기`}
            </button>
          ))}
        </div>
        <p className="hints">하루에 한 번씩 응원할 수 있어요. 나무의 길이는 달라지지 않아요.</p>
      </section>
      {error && <p role="alert">{error}</p>}
      {isFriend && (
        <button
          type="button"
          className="quiet"
          disabled={busy}
          onClick={() =>
            run(
              () => api.removeFriend(id),
              () => router.push("/forest"),
            )
          }
        >
          둘러보기에서 빼기
        </button>
      )}
    </>
  );
}
