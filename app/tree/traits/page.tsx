import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { RadarChart } from "@/app/components/radar-chart";
import { TraitRefresh } from "@/app/components/trait-refresh";
import { TreeArt } from "@/app/components/tree-art";
import { getCurrentUserId } from "@/lib/current-user";
import { getTraits } from "@/lib/traits";

async function Diagnosis() {
  await connection();
  const { scores, targetJob, waiting, running } = await getTraits(await getCurrentUserId());
  const max = Math.max(1, ...scores.map(({ points }) => points));
  return (
    <>
      <TraitRefresh waiting={waiting} running={running} />
      <div className="tree-stage">
        <RadarChart scores={scores} />
      </div>
      <ul className="trait-trees">
        {scores.map(({ trait, points, activities }) => (
          <li key={trait}>
            {/* 가장 많은 특성을 기준으로 나무의 키를 비교한다. */}
            <TreeArt
              length={points === 0 ? 0 : 20 + (points / max) * 60}
              stage={points === 0 ? 0 : 2}
              shape={points === 0 ? null : trait}
              label={`${trait} ${points}`}
            />
            <strong>{trait}</strong>
            {trait === "직무 적합성" && targetJob === "" ? (
              <Link href="/profile">직무를 설정해 주세요</Link>
            ) : (
              <span className="hints">활동 {points}개</span>
            )}
            {activities.length > 0 && (
              <details>
                <summary>활동 보기</summary>
                {activities.map(({ id, title }) => (
                  <p key={id}>
                    <Link href={`/activities/${id}`}>{title}</Link>
                  </p>
                ))}
              </details>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export default function TraitsPage() {
  return (
    <main>
      <h1>특성</h1>
      <p>지금까지 모은 활동이 어떤 특성에 많이 모여 있는지 보여 줍니다. 능력을 평가한 점수가 아닙니다.</p>
      <Suspense fallback={<p>특성을 불러오는 중...</p>}>
        <Diagnosis />
      </Suspense>
      <p>
        <Link href="/?tree=1">나무로 돌아가기</Link>
      </p>
    </main>
  );
}
