import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ForestScene } from "@/app/components/forest-scene";
import { getCurrentUserId } from "@/lib/current-user";
import { getForest } from "@/lib/forest";

async function Forest() {
  await connection();
  const { me, friends, groups, friendCode, friendCount } = await getForest(await getCurrentUserId());
  return (
    <>
      <ForestScene me={me} friends={friends} groups={groups} friendCode={friendCode} />
      {friends.length < friendCount && (
        <p className="hints">
          친구 {friendCount}명 중 내 나무와 비슷한 {friends.length}그루를 보여 줍니다.
        </p>
      )}
      <p>
        <Link href="/settings">친구와 그룹 관리</Link>
      </p>
    </>
  );
}

export default function ForestPage() {
  return (
    <main className="wide arrive">
      <h1 className="unseen">둘러보기</h1>
      <Suspense fallback={<p>숲을 불러오는 중...</p>}>
        <Forest />
      </Suspense>
    </main>
  );
}
