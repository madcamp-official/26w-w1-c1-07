import Link from "next/link";
import { connection } from "next/server";
import { AnalysisPanel } from "@/app/components/analysis-panel";
import { UploadItem } from "@/app/components/upload-item";
import { listActivities } from "@/lib/activities";
import { listAnalyses } from "@/lib/analysis";
import { getCurrentUserId } from "@/lib/current-user";
import { listMonths, listWaitingDiaries } from "@/lib/diaries";
import { logError } from "@/lib/log";
import { calendarDay, formatDay } from "@/lib/time-rules";
import { getTree } from "@/lib/tree";
import { listUploads } from "@/lib/uploads";

async function load() {
  try {
    const userId = await getCurrentUserId();
    const [waiting, uploads, months, activities, tree] = await Promise.all([
      listWaitingDiaries(userId),
      listUploads(userId, true),
      listMonths(userId),
      listActivities(userId),
      getTree(userId),
    ]);
    const analyses = await listAnalyses(waiting.map(({ id }) => id));
    const month = calendarDay(new Date()).slice(0, 7);
    return {
      waiting,
      uploads,
      analyses,
      written: months.find((item) => item.month === month)?.count ?? 0,
      activities: activities.length,
      restDays: tree.restDays,
    };
  } catch (error) {
    logError("메모 읽기 실패", error);
    return null;
  }
}

// 일기 오른쪽에 붙는 메모지: 쓰는 법, 이번 달 요약, 아직 수집하지 않은 활동(예전의 수집 바구니)
export async function DiaryNotes() {
  await connection();
  const data = await load();
  return (
    <>
      <section className="note guide">
        <h2>이렇게 써 보세요</h2>
        <ul>
          <li>언제, 누구와, 무엇을 했나요?</li>
          <li>내가 맡은 일과 그렇게 한 이유는?</li>
          <li>막힌 점은 어떻게 풀었나요?</li>
          <li>사람 수, 시간, 점수처럼 숫자로 남는 결과는?</li>
        </ul>
        <p className="example">
          <b>짧게</b> 팀 회의를 했다.
        </p>
        <p className="example">
          <b>자세히</b> 축제 홍보팀 5명이 포스터 문구를 정했다. 의견이 갈려서 내가 투표를 제안했고, 30분 만에
          정했다.
        </p>
      </section>
      {data ? (
        <>
          <section className="note summary">
            <h2>이번 달 기록</h2>
            <p>
              일기 <b>{data.written}편</b> · 모은 활동 <b>{data.activities}개</b>
            </p>
            {data.restDays >= 2 && <p>{data.restDays}일 쉬었어요. 오늘 한 줄부터 다시 시작해요.</p>}
            <p className="hints">저장하면 일기에서 활동을 찾아 드려요.</p>
          </section>
          {(data.waiting.length > 0 || data.uploads.length > 0) && <h2>아직 수집하지 않은 활동</h2>}
          {data.waiting.map(({ id, createdAt }) => (
            <section key={id} className="found">
              <h3>
                <Link href={`/diaries?month=${calendarDay(createdAt).slice(0, 7)}&diary=${id}`}>
                  {formatDay(calendarDay(createdAt))} 일기
                </Link>
              </h3>
              <AnalysisPanel diaryId={id} analysis={data.analyses.get(id) ?? null} />
            </section>
          ))}
          <ul className="diary-list">
            {data.uploads.map((upload) => (
              <UploadItem key={upload.id} upload={upload} />
            ))}
          </ul>
        </>
      ) : (
        <p role="alert">지난 기록을 불러오지 못했습니다. 일기는 그대로 쓸 수 있어요.</p>
      )}
      <p className="hints">
        이미 정리한 이력서나 자료가 있나요? <Link href="/upload">파일에서 가져오기</Link>
      </p>
    </>
  );
}
