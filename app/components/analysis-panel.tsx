"use client";

import { Icon } from "./ui-icon";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ActivityCard } from "@/app/components/activity-card";
import { StoryCard } from "@/app/components/story-card";
import { useSend } from "@/app/components/use-send";
import type { AnalysisState } from "@/lib/analysis";
import { api } from "@/lib/api-client";

type Props = { diaryId: string; analysis: AnalysisState | null };

// 분석 상태에 따라 기다림, 다시 시도, 수집할 활동 중 하나를 보여 준다.
export function AnalysisPanel({ diaryId, analysis }: Props) {
  const router = useRouter();
  const { busy, error, run } = useSend();
  const running = analysis?.status === "running";

  // 분석하는 동안 2초마다 서버에 새 결과가 있는지 확인한다.
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => router.refresh(), 2000);
    return () => clearInterval(timer);
  }, [running, router]);

  if (running) {
    return (
      <p className="analysis" role="status">
        <Icon name="sprout" /> 활동을 찾고 있어요.
      </p>
    );
  }

  if (!analysis || analysis.status === "failed" || analysis.status === "stale") {
    const message = !analysis
      ? "아직 활동을 찾지 않은 일기입니다."
      : analysis.status === "failed"
        ? "활동을 찾지 못했습니다. 일기는 안전하게 저장되어 있어요."
        : "일기가 바뀌었습니다. 활동을 다시 찾을 수 있어요.";
    return (
      <div className="analysis">
        <p>{message}</p>
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button
            type="button"
            className="quiet"
            disabled={busy}
            onClick={() => run(() => api.analyzeDiary(diaryId))}
          >
            {analysis ? "다시 찾기" : "활동 찾기"}
          </button>
        </div>
      </div>
    );
  }

  if (analysis.proposals.length === 0) {
    return (
      <p className="analysis hints" role="status">
        {analysis.collectedCount > 0
          ? `이 일기에서 ${analysis.collectedCount}개를 수집했어요.`
          : "수집할 활동이 없어 일기로만 보관합니다."}
      </p>
    );
  }
  return (
    <div className="analysis">
      {analysis.proposals.map((proposal) =>
        proposal.kind === "activity" ? (
          <ActivityCard key={proposal.id} id={proposal.id} proposal={proposal.data} />
        ) : (
          <StoryCard key={proposal.id} id={proposal.id} proposal={proposal.data} />
        ),
      )}
    </div>
  );
}
