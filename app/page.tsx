import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { DiaryNotes } from "@/app/components/diary-notes";
import { HomeRoom } from "@/app/components/home-room";
import { MyTreeMenu } from "@/app/components/my-tree-menu";
import { TreeView } from "@/app/components/tree-view";
import { getCurrentUserId } from "@/lib/current-user";
import { getSettings, getTree, toLook } from "@/lib/tree";
import { STAGES, nearOf } from "@/lib/tree-rules";

// 화분과 나무. 나무로 다가갈 때 near배로 커진다(scenes.css).
function Plant({ near = 1, children }: { near?: number; children?: ReactNode }) {
  return (
    <div className="room-plant" style={{ "--near": near } as React.CSSProperties}>
      <div className="room-pot" />
      <div className="room-tree">{children}</div>
      {/* 나무 밑동이 화분의 잎 사이에서 나온 것처럼 앞쪽 잎을 한 번 더 놓는다. */}
      <div className="room-pot room-leaves" />
    </div>
  );
}

// 화분에 심은 내 나무. 성장 단계와 길이, 모양이 그대로 반영된다.
async function MyPlant() {
  await connection();
  const userId = await getCurrentUserId();
  const [tree, { decorations }] = await Promise.all([getTree(userId), getSettings(userId)]);
  const near = nearOf(tree.length);
  return (
    <Plant near={near}>
      <TreeView
        near={near}
        tree={toLook(userId, tree, decorations)}
        label={`내 나무, ${STAGES[tree.stage].name} ${tree.length}cm`}
      />
    </Plant>
  );
}

export default function Home() {
  return (
    <HomeRoom
      plant={
        <Suspense fallback={<Plant />}>
          <MyPlant />
        </Suspense>
      }
      notes={
        <Suspense fallback={<p>메모를 붙이는 중...</p>}>
          <DiaryNotes />
        </Suspense>
      }
      treeMenu={
        <Suspense fallback={<p className="tree-wait">나무를 살펴보는 중...</p>}>
          <MyTreeMenu />
        </Suspense>
      }
    />
  );
}
