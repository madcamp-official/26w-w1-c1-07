"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ActivityCard } from "@/app/components/activity-card";
import { ProfileProposal } from "@/app/components/profile-proposal";
import { StoryCard } from "@/app/components/story-card";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import type { Upload } from "@/lib/uploads";

// 올린 파일 하나와 그 안에서 찾은 활동
export function UploadItem({ upload }: { upload: Upload }) {
  const { id, name, status, message, canRetry, unchecked, proposals, collectedCount } = upload;
  const router = useRouter();
  const { busy, error, run } = useSend();
  const running = status === "running";
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => router.refresh(), 2500);
    return () => clearInterval(timer);
  }, [running, router]);

  return (
    <li>
      <h3>{name}</h3>
      {running && <p role="status">파일을 읽고 있어요.</p>}
      {status === "failed" && <p role="alert">{message ?? "파일을 읽지 못했습니다."}</p>}
      {status === "done" && proposals.length === 0 && (
        <p>{collectedCount > 0 ? `${collectedCount}개를 수집했어요.` : "찾은 활동이 없습니다."}</p>
      )}
      {unchecked && proposals.length > 0 && (
        <p className="check">
          사진과 PDF는 원문과 자동으로 비교하지 못했습니다. 이름과 날짜, 숫자를 파일과 비교해 주세요.
        </p>
      )}
      <div className="stack">
        {proposals.map((proposal) =>
          proposal.kind === "activity" ? (
            <ActivityCard key={proposal.id} id={proposal.id} proposal={proposal.data} />
          ) : proposal.kind === "story" ? (
            <StoryCard key={proposal.id} id={proposal.id} proposal={proposal.data} />
          ) : (
            <ProfileProposal key={proposal.id} id={proposal.id} data={proposal.data} />
          ),
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {!running && (
        <div className="actions">
          <button type="button" className="quiet" disabled={busy} onClick={() => run(() => api.deleteUpload(id))}>
            목록에서 지우기
          </button>
          {status === "failed" && canRetry && (
            <button type="button" disabled={busy} onClick={() => run(() => api.retryUpload(id))}>
              다시 읽기
            </button>
          )}
        </div>
      )}
    </li>
  );
}
