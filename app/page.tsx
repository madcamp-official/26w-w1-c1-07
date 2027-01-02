import { Icon } from "./components/ui-icon";
import { Suspense } from "react";
import { connection } from "next/server";
import { DiaryForm } from "@/app/components/diary-form";
import { DiaryItem } from "@/app/components/diary-item";
import { listActivities, listStories } from "@/lib/activities";
import { FIELD_LABELS, formatPeriod, getReadiness } from "@/lib/activity-rules";
import { listAnalyses } from "@/lib/analysis";
import { getCurrentUserId } from "@/lib/current-user";
import { listDiaries } from "@/lib/diaries";

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});

async function loadRecords() {
  try {
    const userId = await getCurrentUserId();
    const diaries = await listDiaries(userId);
    // 서로 기다릴 필요가 없는 조회는 동시에 실행한다.
    const [analyses, activities, stories] = await Promise.all([
      listAnalyses(diaries.map((diary) => diary.id)),
      listActivities(userId),
      listStories(userId),
    ]);
    return { diaries, analyses, activities, stories };
  } catch (error) {
    console.error("기록 읽기 실패:", error);
    return null;
  }
}

// 이 컴포넌트는 서버에서 실행된다. 브라우저에는 완성된 결과만 간다.
async function Records() {
  // 여기부터는 미리 만들어 두지 않고, 사용자가 접속할 때마다 실행한다.
  await connection();
  const records = await loadRecords();
  if (!records) {
    return <p role="alert">기록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>;
  }
  const { diaries, analyses, activities, stories } = records;

  return (
    <div className="grid">
      <section>
        <h2><Icon name="book" />지난 일기 <span>{diaries.length}</span></h2>
        {diaries.length === 0 && <p>아직 쓴 일기가 없습니다. 오늘의 첫 일기를 남겨 보세요.</p>}
        <ul className="diary-list">
          {diaries.map((diary) => (
            <DiaryItem
              key={diary.id}
              id={diary.id}
              content={diary.content}
              writtenAt={dateFormat.format(diary.createdAt)}
              edited={diary.updatedAt.getTime() > diary.createdAt.getTime()}
              analysis={analyses.get(diary.id) ?? null}
            />
          ))}
        </ul>

      </section>
      <aside>
        <h2><Icon name="leaf" />모은 활동 <span>{activities.length}</span></h2>
        {activities.length === 0 && <p>아직 수집한 활동이 없습니다.</p>}
        <ul className="diary-list">
          {activities.map((activity) => (
            <li key={activity.id}>
              <details>
                <summary>{activity.title}</summary>
                <p className="written-at">
                  {formatPeriod(activity)}
                  {activity.skills.length > 0 && ` · ${activity.skills.join(", ")}`}
                </p>
                <p>{getReadiness(activity).message}</p>
                <dl>
                  {activity.fields.map((item, index) => (
                    <div key={index}>
                      <dt>{FIELD_LABELS[item.field]}</dt>
                      <dd>{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            </li>
          ))}
        </ul>

        <h2><Icon name="bookmark" />이야기 소재 <span>{stories.length}</span></h2>
        {stories.length === 0 && <p>아직 수집한 이야기 소재가 없습니다.</p>}
        <ul className="diary-list">
          {stories.map((story) => (
            <li key={story.id}>
              <p className="written-at">{story.type}</p>
              <p className="content">{story.value}</p>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

async function Today() {
  await connection();
  return new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "full",
    timeZone: "Asia/Seoul",
  }).format(new Date());
}

export default function Home() {
  return (
    <main className="journal">
      <DiaryForm date={<Suspense fallback="오늘"><Today /></Suspense>} />
      <div className="wrap">
        {/* DB를 기다리는 동안 나머지 화면은 먼저 보이고, 이 부분만 나중에 채워진다. */}
        <Suspense fallback={<p>기록을 불러오는 중...</p>}>
          <Records />
        </Suspense>
      </div>
    </main>
  );
}
