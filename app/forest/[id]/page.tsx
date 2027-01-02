import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { PairScene } from "@/app/components/pair-scene";
import { TreeActions } from "@/app/components/tree-actions";
import { getCurrentUserId } from "@/lib/current-user";
import { getOtherTree } from "@/lib/forest";
import { isId } from "@/lib/http";
import { getTree, toLook } from "@/lib/tree";

async function Compare({ params }: { params: PageProps<"/forest/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const userId = await getCurrentUserId();
  const [mine, other] = await Promise.all([getTree(userId), isId(id) ? getOtherTree(userId, id) : null]);
  if (!other) return <p>볼 수 없는 나무입니다.</p>;
  const { tree, isFriend, sent } = other;
  return (
    <>
      <PairScene mine={toLook(userId, mine)} other={tree} />
      <TreeActions id={tree.id} isFriend={isFriend} sent={sent} />
    </>
  );
}

export default function ComparePage({ params }: PageProps<"/forest/[id]">) {
  return (
    <main className="wide arrive">
      <h1>나무 비교</h1>
      <Suspense fallback={<p>나무를 불러오는 중...</p>}>
        <Compare params={params} />
      </Suspense>
      <p>
        <Link href="/forest">둘러보기로 돌아가기</Link>
      </p>
    </main>
  );
}
