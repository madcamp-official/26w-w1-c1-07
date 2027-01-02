import "@/app/extra.css";
import Link from "next/link";
import { connection } from "next/server";
import type { RadarLeaf } from "@/app/components/radar-chart";
import { TraitRefresh } from "@/app/components/trait-refresh";
import { RestReminder } from "@/app/components/rest-reminder";
import { TreeMenu } from "@/app/components/tree-menu";
import { getCurrentUserId } from "@/lib/current-user";
import { getTraits } from "@/lib/traits";
import { listCheers } from "@/lib/forest";
import { CHEERS, treeName } from "@/lib/forest-rules";
import { formatDay } from "@/lib/time-rules";
import { getTree } from "@/lib/tree";
import { SHAPES, STAGES, getNextStage } from "@/lib/tree-rules";

// 나무 바로 앞에서 보이는 메뉴와 팻말. 나무는 방에 있는 것을 그대로 쓴다.
export async function MyTreeMenu() {
  await connection();
  const userId = await getCurrentUserId();
  const [tree, traits, cheers] = await Promise.all([
    getTree(userId),
    getTraits(userId),
    listCheers(userId),
  ]);
  const { length, stage, writtenDays, restDays, shape, testCount } = tree;
  const next = getNextStage(tree);
  // 특성마다 모아 둔 활동을 활동마다 배정된 특성으로 바꾼다.
  const leaves = new Map<string, RadarLeaf>();
  traits.scores.forEach(({ activities }, trait) =>
    activities.forEach(({ id, title }) => {
      const leaf = leaves.get(id) ?? { id, title, traits: [] };
      leaf.traits.push(trait);
      leaves.set(id, leaf);
    }),
  );

  return (
    <TreeMenu
      scores={traits.scores.map(({ trait, points }) => ({ trait, points }))}
      leaves={[...leaves.values()]}
      about={
        shape && (
          <p>
            {traits.top} 활동이 많아 {SHAPES[shape]}가 되었어요. <Link href="/tree/traits">특성 자세히 보기</Link>
          </p>
        )
      }
      news={
        <>
          <RestReminder days={restDays} />
          {cheers.length > 0 && (
            <section className="card" aria-label="받은 응원">
              <h2>받은 응원</h2>
              <ul className="evidence">
                {cheers.map((cheer, i) => (
                  <li key={i}>
                    {treeName(cheer)} 님이 {CHEERS[cheer.kind]}
                    {cheer.kind === "water" ? "을" : "를"} 주었어요.{" "}
                    <span className="hints">{formatDay(cheer.day)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <TraitRefresh waiting={traits.waiting} running={traits.running} />
        </>
      }
    >
      <h2>
        {STAGES[stage].name} {length}cm
      </h2>
      {next && (
        <>
          <p>
            {next.name}까지{" "}
            {[
              next.left > 0 && `일기 ${next.left}${testCount === null ? "일" : "번"}`,
              next.streak > 0 && `${next.streak}일 연속 쓰기`,
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
          <div
            className="bar"
            role="progressbar"
            aria-label={`${next.name}까지`}
            aria-valuenow={Math.round(next.progress * 100)}
          >
            <span style={{ width: `${next.progress * 100}%` }} />
          </div>
        </>
      )}
      <p className="hints">
        {testCount === null ? `일기를 쓴 날 ${writtenDays}일` : `쓴 일기 ${testCount}번 (테스트 기준)`}
      </p>
    </TreeMenu>
  );
}
