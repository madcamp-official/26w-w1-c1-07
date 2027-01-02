"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { TreeArt } from "@/app/components/tree-art";
import { useScene } from "@/app/components/use-scene";
import type { TreeLook } from "@/lib/three/tree";

type Props = { tree: TreeLook; label: string; near: number };

// 내 방의 화분에 심은 3D 나무. near는 나무로 다가갔을 때 커지는 배율이다.
export function TreeView({ tree, label, near }: Props) {
  const sharpness = useSearchParams().has("tree") ? near : 1;
  const { box, scene, failed } = useScene(tree, (scenes, element, base) => {
    const made = scenes.mountTree(element, { ...base, tree });
    made.sharpen(sharpness);
    return made;
  });
  // 다가가면 커진 만큼 촘촘하게 그려 흐려지지 않게 한다.
  useEffect(() => scene.current?.sharpen(sharpness), [scene, sharpness]);

  return (
    <div ref={box} className="tree-view" role="img" aria-label={label}>
      {failed && <TreeArt {...tree} label="" />}
    </div>
  );
}
