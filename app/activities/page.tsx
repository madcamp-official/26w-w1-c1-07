import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ActivityTree } from "@/app/components/activity-tree";
import { filterActivities, listActivities } from "@/lib/activities";
import { CATEGORIES, formatPeriod, getReadiness } from "@/lib/activity-rules";
import { getCurrentUserId } from "@/lib/current-user";

type Props = { searchParams: PageProps<"/activities">["searchParams"] };

async function ActivityList({ searchParams }: Props) {
  await connection();
  const query = await searchParams;
  const read = (name: string) => (typeof query[name] === "string" ? query[name].trim() : "");
  const filter = {
    text: read("text"),
    skill: read("skill"),
    category: read("category"),
    from: read("from"),
    to: read("to"),
  };
  const all = await listActivities(await getCurrentUserId());
  const activities = filterActivities(all, filter);
  const skills = [...new Set(all.flatMap((activity) => activity.skills))].sort();
  const filtered = Object.values(filter).some(Boolean);

  return (
    <>
      {filtered && (
        <p role="status">
          {activities.length}개를 찾았습니다. <Link href="/activities">모두 보기</Link>
        </p>
      )}
      <ActivityTree activities={activities} />
      {all.length === 0 && <p>아직 모은 활동이 없습니다. 일기를 쓰거나 아래에서 직접 추가하면 잎이 달려요.</p>}
      <div className="actions">
        <Link className="button-link" href="/activities/new">
          활동 직접 추가
        </Link>
        <Link className="button-link" href="/upload">
          파일에서 가져오기
        </Link>
      </div>
      <details open={filtered}>
        <summary>활동 찾기</summary>
        <Form action="/activities" className="row">
          <label>
            찾을 말
            <input name="text" defaultValue={filter.text} maxLength={100} />
          </label>
          <label>
            종류
            <select name="category" defaultValue={filter.category}>
              <option value="">전체</option>
              {CATEGORIES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            기술
            <select name="skill" defaultValue={filter.skill}>
              <option value="">전체</option>
              {skills.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            언제부터
            <input name="from" type="month" defaultValue={filter.from} />
          </label>
          <label>
            언제까지
            <input name="to" type="month" defaultValue={filter.to} />
          </label>
          <button type="submit">찾기</button>
        </Form>
      </details>
      <details>
        <summary>목록으로 보기 ({activities.length}개)</summary>
        <ul className="diary-list">
          {activities.map((activity) => {
            const { message, missing } = getReadiness(activity);
            return (
              <li key={activity.id}>
                <h2>
                  <Link href={`/activities/${activity.id}`}>{activity.title}</Link>
                </h2>
                <p className="written-at">
                  {[activity.category, formatPeriod(activity), ...activity.skills]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p>{message}</p>
                {missing.length > 0 && <p className="hints">더 쓰면 좋은 칸: {missing.join(", ")}</p>}
              </li>
            );
          })}
        </ul>
      </details>
    </>
  );
}

export default function ActivitiesPage({ searchParams }: PageProps<"/activities">) {
  return (
    <main className="wide arrive">
      <div className="between">
        <h1>모은 활동</h1>
        <Link href="/?tree=1">나의 나무로 돌아가기</Link>
      </div>
      <Suspense fallback={<p>활동을 불러오는 중...</p>}>
        <ActivityList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
