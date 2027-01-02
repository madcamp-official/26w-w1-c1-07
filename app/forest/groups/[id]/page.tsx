import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { GroveScene } from "@/app/components/grove-scene";
import { GroupGoals } from "@/app/components/group-goals";
import { getCurrentUserId } from "@/lib/current-user";
import { getGroup } from "@/lib/forest";
import { isId } from "@/lib/http";
import { calendarDay, formatDday } from "@/lib/time-rules";

async function GroupForest({ params }: { params: PageProps<"/forest/groups/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const userId = await getCurrentUserId();
  const group = isId(id) ? await getGroup(userId, id) : null;
  if (!group) return <p>볼 수 없는 숲입니다.</p>;
  const today = calendarDay(new Date());
  const wrote = group.trees.filter(({ wroteToday }) => wroteToday).length;
  return (
    <>
      <h1>{group.name} 숲</h1>
      <p>
        {group.members}명 중 {wrote}명이 오늘 기록했어요.
        {group.code && ` 그룹 코드는 ${group.code}입니다.`}
      </p>
      <GroveScene
        mine={userId}
        trees={group.trees.map(({ id, nickname, alias, length, stage, shape, wither }) => ({
          id,
          nickname,
          alias,
          length,
          stage,
          shape,
          wither,
        }))}
      />
      <h2>공동 목표</h2>
      <p className="hints">서로의 기록 내용은 볼 수 없고, 오늘 기록했는지만 보입니다.</p>
      <GroupGoals
        groupId={id}
        goals={group.goals.map(({ id, title, date }) => ({
          id,
          title,
          dday: date && formatDday(today, date),
        }))}
      />
    </>
  );
}

export default function GroupPage({ params }: PageProps<"/forest/groups/[id]">) {
  return (
    <main className="wide arrive">
      <Suspense fallback={<p>숲을 불러오는 중...</p>}>
        <GroupForest params={params} />
      </Suspense>
      <p>
        <Link href="/forest">둘러보기로 돌아가기</Link>
      </p>
    </main>
  );
}
