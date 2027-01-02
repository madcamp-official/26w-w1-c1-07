"use client";

import { TreeArt } from "@/app/components/tree-art";
import { useLeave } from "@/app/components/use-leave";
import { useScene } from "@/app/components/use-scene";
import { treeName, type ForestTree } from "@/lib/forest-rules";

// 그룹의 숲. 나무 사이를 걸어 다니며 구경하고, 나무를 누르면 내 나무와 비교한다.
export function GroveScene({ trees, mine }: { trees: ForestTree[]; mine: string }) {
  const { leaving, leave } = useLeave();
  const looks = trees.map(({ id, length, stage, shape, wither }) => ({ id, length, stage, shape, wither }));
  const { box, failed } = useScene({ looks, mine }, (scenes, element, base) =>
    scenes.mountGrove(element, { ...base, trees: looks, mine, onPick: pick }),
  );
  const hrefOf = (id: string) => (id === mine ? "/?tree=1" : `/forest/${id}`);
  function pick(id: string) {
    leave("zoom", hrefOf(id), 750);
  }
  return (
    <>
      <div
        ref={box}
        className="forest grove"
        data-leave={leaving ?? undefined}
        role="group"
        aria-label="그룹의 숲"
        tabIndex={0}
      >
        {trees.map((tree) => (
          <button
            key={tree.id}
            type="button"
            className={tree.id === mine ? "bare spot mine" : "bare spot"}
            data-spot={tree.id}
            onClick={() => pick(tree.id)}
          >
            {failed && <TreeArt {...tree} label="" />}
            {tree.id === mine ? "내 나무" : treeName(tree)}
          </button>
        ))}
      </div>
      <p className="hints">스크롤이나 화살표 키로 걷고, 끌면 고개를 돌려요. 나무를 누르면 내 나무와 비교합니다.</p>
    </>
  );
}
