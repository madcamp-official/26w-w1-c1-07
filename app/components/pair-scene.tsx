"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { TreeArt } from "@/app/components/tree-art";
import { useScene } from "@/app/components/use-scene";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { treeName, type ForestTree } from "@/lib/forest-rules";
import type { TreeLook } from "@/lib/three/tree";
import { STAGES } from "@/lib/tree-rules";

// 왼쪽에 내 나무, 오른쪽에 상대의 나무를 같은 비율로 세운다. 빈 곳을 누르면 둘러보기로 돌아간다.
export function PairScene({ mine, other }: { mine: TreeLook; other: ForestTree }) {
  const router = useRouter();
  const { id, length, stage, shape, wither } = other;
  const theirs = { id, length, stage, shape, wither };
  const { box, failed } = useScene({ mine, theirs }, (scenes, element, base) =>
    scenes.mountPair(element, { ...base, trees: [mine, theirs] }),
  );
  const gap = Math.abs(mine.length - length);
  const name = treeName(other);
  return (
    <>
      <div ref={box} className="pair" role="group" aria-label="나무 비교" onClick={() => router.push("/forest")}>
        {failed && (
          <div className="flat-pair">
            <TreeArt {...mine} label="내 나무" />
            <TreeArt {...other} label={name} />
          </div>
        )}
        <div className="pair-sign left">
          <strong>나</strong>
          <span>
            {STAGES[mine.stage].name} · {mine.length}cm
          </span>
        </div>
        <div className="pair-sign right" onClick={(event) => event.stopPropagation()}>
          <AliasName key={name} id={id} alias={other.alias} nickname={other.nickname} />
          <span>
            {STAGES[stage].name} · {length}cm
          </span>
        </div>
      </div>
      <p className="center">
        {gap === 0
          ? "두 나무의 길이가 같아요."
          : `${mine.length > length ? "내 나무" : `${name} 님의 나무`}가 ${gap}cm 더 길어요.`}{" "}
        <span className="hints">서로의 활동은 보이지 않아요.</span>
      </p>
    </>
  );
}

// 이름을 누르면 그 자리에서 별칭을 붙인다. 비워서 저장하면 익명 이름으로 돌아간다.
function AliasName({ id, alias, nickname }: { id: string; alias: string | null; nickname: string }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(alias ?? "");
  const { busy, error, run } = useSend();
  useLayoutEffect(() => () => setEditing(false), []);
  if (!editing) {
    return (
      <>
        <button type="button" className="bare alias" title="눌러서 별칭 정하기" onClick={() => setEditing(true)}>
          {alias ?? nickname}
        </button>
        {alias && <small>{nickname}</small>}
      </>
    );
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run(
          () => api.setAlias(id, text),
          () => setEditing(false),
        );
      }}
    >
      <label>
        별칭 (나에게만 보여요)
        <input autoFocus value={text} maxLength={20} placeholder={nickname} onChange={(event) => setText(event.target.value)} />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="row">
        <button type="submit" disabled={busy || text.trim() === (alias ?? "")}>
          저장
        </button>
        <button type="button" className="quiet" onClick={() => setEditing(false)}>
          취소
        </button>
      </div>
    </form>
  );
}
