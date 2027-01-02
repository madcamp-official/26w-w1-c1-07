import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ApplicationItem, NewApplication } from "@/app/components/application-form";
import { RecommendForm, RecommendItem } from "@/app/components/recommend-tools";
import { getCurrentUserId } from "@/lib/current-user";
import { listApplications } from "@/lib/plans";
import { getRecommendations } from "@/lib/recommendations";
import { calendarDay, formatDay, formatDday } from "@/lib/time-rules";

async function Activities() {
  await connection();
  const userId = await getCurrentUserId();
  const [found, applications] = await Promise.all([getRecommendations(userId), listApplications(userId)]);
  const today = calendarDay(new Date());
  const show = (date: string | null) =>
    date && `${formatDday(today, date)} (${formatDay(date)} 마감)`;
  const saved = new Set(applications.map(({ url }) => url));
  return (
    <>
      <h2>활동 추천</h2>
      <RecommendForm prompt={found?.prompt ?? ""} running={found?.status === "running"} />
      {found?.status === "failed" && <p role="alert">활동을 찾지 못했습니다. 다시 시도해 주세요.</p>}
      {found?.status === "done" && found.results.length === 0 && (
        <p>지금 모집하는 활동을 찾지 못했습니다. 원하는 활동을 조금 넓게 써 주세요.</p>
      )}
      {found && found.results.length > 0 && (
        <>
          <p className="hints">웹에서 찾은 결과입니다. 지원하기 전에 자격과 마감일을 사이트에서 확인해 주세요.</p>
          <ul className="diary-list">
            {found.results.map((item) => (
              <RecommendItem
                key={item.url + item.title}
                recommendation={item}
                deadline={show(item.deadline)}
                saved={saved.has(item.url)}
              />
            ))}
          </ul>
        </>
      )}
      <h2>내 지원 현황</h2>
      <NewApplication />
      {applications.length === 0 && <p>아직 등록한 지원 내역이 없습니다.</p>}
      <ul className="diary-list">
        {applications.map(({ id, ...application }) => (
          <ApplicationItem
            key={id}
            id={id}
            application={application}
            deadline={show(application.deadline)}
          />
        ))}
      </ul>
    </>
  );
}

export default function ActivityPlansPage() {
  return (
    <main>
      <h1>활동 지원</h1>
      <Suspense fallback={<p>불러오는 중...</p>}>
        <Activities />
      </Suspense>
      <p>
        <Link href="/documents">서가로 돌아가기</Link> · <Link href="/plans">계획 보기</Link>
      </p>
    </main>
  );
}
