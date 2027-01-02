"use client";

import Link from "next/link";
import { useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AddPeople } from "@/app/components/code-dialog";
import { TreeArt } from "@/app/components/tree-art";
import { useLeave } from "@/app/components/use-leave";
import { useScene } from "@/app/components/use-scene";
import { api } from "@/lib/api-client";
import { treeName, type ForestTree } from "@/lib/forest-rules";
import { STAGES } from "@/lib/tree-rules";

type Props = {
  me: ForestTree;
  friends: (ForestTree & { near: number })[];
  groups: { id: string; name: string; count: number; trees: ForestTree[] }[];
  friendCode: string;
};

// 둘러보기. 내 나무를 가운데에 두고 친구 나무가 천천히 돈다. 그룹의 숲은 멀리 모여 있다.
export function ForestScene({ me, friends, groups, friendCode }: Props) {
  const router = useRouter();
  const { leaving, leave } = useLeave();
  const [adding, setAdding] = useState(false);
  const [carrying, setCarrying] = useState(false);
  const [message, setMessage] = useState("");
  const [center, setCenter] = useState("50% 60%");

  // 별칭만 바뀌었을 때는 장면을 다시 만들지 않는다.
  const look = ({ id, length, stage, shape, wither }: ForestTree) => ({ id, length, stage, shape, wither });
  const data = {
    me: look(me),
    friends: friends.map((tree) => ({ ...look(tree), near: tree.near })),
    groups: groups.map(({ id, trees }) => ({ id: `group-${id}`, trees: [me, ...trees].map(look) })),
  };
  const { box, scene, failed } = useScene(data, (scenes, element, base) =>
    scenes.mountForest(element, { ...base, ...data, onPick: pick }),
  );

  function carry(on: boolean) {
    setCarrying(on);
    scene.current?.carry(on);
  }
  useLayoutEffect(
    () => () => {
      setCarrying(false);
      setAdding(false);
      setMessage("");
    },
    [],
  );

  // 고른 나무 쪽으로 다가가면서 화면을 바꾼다.
  function enter(id: string, name: string, href: string) {
    const spot = box.current?.querySelector(`[data-spot="${id}"]`)?.getBoundingClientRect();
    const area = box.current?.getBoundingClientRect();
    if (spot && area) setCenter(`${spot.x + spot.width / 2 - area.x}px ${spot.y - 40 - area.y}px`);
    leave(name, href, 750);
  }

  async function water(friend: ForestTree) {
    const name = treeName(friend);
    carry(false);
    setMessage(`${name} 님의 나무에 물을 주고 있어요.`);
    const [error] = await Promise.all([api.cheer(friend.id, "water"), scene.current?.pour(friend.id)]);
    setMessage(error ?? `${name} 님에게 응원을 보냈어요.`);
    if (!error) router.refresh();
  }

  function pick(id: string) {
    if (id === "can") {
      carry(!carrying);
      setMessage(carrying ? "" : "물을 줄 친구의 나무를 골라 주세요.");
      return;
    }
    const friend = friends.find((tree) => tree.id === id);
    if (carrying) {
      if (friend) void water(friend);
      else setMessage("물은 친구의 나무에 줄 수 있어요.");
      return;
    }
    if (id === "me") enter(id, "zoom", "/?tree=1");
    else if (friend) enter(id, "zoom", `/forest/${id}`);
    else enter(id, "zoom", `/forest/groups/${id.slice("group-".length)}`);
  }

  const alone = friends.length === 0 && groups.length === 0;
  return (
    <>
      <div
        ref={box}
        className="forest"
        data-leave={leaving ?? undefined}
        data-carrying={carrying || undefined}
        style={{ transformOrigin: center }}
        role="group"
        aria-label="친구 숲"
        tabIndex={0}
        onKeyDown={(event) => event.key === "Escape" && carry(false)}
      >
        <button type="button" className="sky" onClick={() => setAdding(true)}>
          <i aria-hidden />
          <i aria-hidden />
          <span>하늘을 눌러 친구와 그룹 추가</span>
        </button>
        {failed ? (
          <ul className="flat-forest">
            {[me, ...friends].map((tree) => (
              <li key={tree.id}>
                <Link href={tree.id === me.id ? "/?tree=1" : `/forest/${tree.id}`}>
                  <TreeArt {...tree} label="" />
                  {treeName(tree)}
                </Link>
              </li>
            ))}
            {groups.map(({ id, name }) => (
              <li key={id}>
                <Link href={`/forest/groups/${id}`}>{name}</Link>
              </li>
            ))}
          </ul>
        ) : (
          <>
            <button type="button" className="bare spot" data-spot="me" onClick={() => pick("me")}>
              내 나무
            </button>
            {friends.map((tree) => (
              <button
                key={tree.id}
                type="button"
                className="bare spot"
                data-spot={tree.id}
                aria-label={`${treeName(tree)}, ${STAGES[tree.stage].name}`}
                onClick={() => pick(tree.id)}
              >
                {treeName(tree)}
              </button>
            ))}
            {groups.map(({ id, name, count }) => (
              <button
                key={id}
                type="button"
                className="bare spot wood-name"
                data-spot={`group-${id}`}
                onClick={() => pick(`group-${id}`)}
              >
                {name} · {count}명
              </button>
            ))}
            {!alone && (
              <button
                type="button"
                className="bare spot"
                data-spot="can"
                aria-pressed={carrying}
                onClick={() => pick("can")}
              >
                {carrying ? "내려놓기" : "물뿌리개"}
              </button>
            )}
          </>
        )}
        {message && (
          <p role="status" className="forest-message">
            {message}
          </p>
        )}
      </div>
      <p className="hints">
        {alone
          ? "아직 함께하는 나무가 없어요. 하늘을 누르고 친구 코드를 입력해 주세요."
          : "좌우로 스크롤하면 빠르게 돌고, 끌면 다른 각도에서 볼 수 있어요. 물뿌리개를 들고 친구 나무를 누르면 응원을 보냅니다."}
      </p>
      <AddPeople open={adding} friendCode={friendCode} onClose={() => setAdding(false)} />
    </>
  );
}
