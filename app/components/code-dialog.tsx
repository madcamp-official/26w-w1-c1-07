"use client";

import { useEffect, useRef, useState } from "react";
import { CopyCode } from "@/app/components/settings-panel";
import { TreeArt } from "@/app/components/tree-art";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";

const WAYS = {
  friend: { label: "친구 추가", input: "친구 코드", button: "추가하기", send: api.addFriend },
  join: { label: "그룹 참여", input: "그룹 코드", button: "참여하기", send: api.joinGroup },
  create: { label: "새 그룹", input: "그룹 이름", button: "만들기", send: api.createGroup },
} as const;
type Way = keyof typeof WAYS;

const PLANT = { length: 46, stage: 3, shape: null, label: "" };

// 하늘을 누르면 열리는 창. 왼쪽은 나무 두 그루(친구), 오른쪽은 여러 그루(그룹)라 그림만 봐도 구분된다.
// 닫으면 쓰던 내용이 지워지도록 안쪽을 새로 만든다.
export function AddPeople({ open, friendCode, onClose }: { open: boolean; friendCode: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  return (
    <dialog ref={dialog} className="add-people" aria-label="친구와 그룹 추가" onClose={onClose}>
      {open && (
        <>
          <div className="between">
            <h2>함께 나무를 키울 사람이 있나요?</h2>
            <button type="button" className="quiet" onClick={onClose}>
              닫기
            </button>
          </div>
          <div className="ways">
            <section aria-label="친구 추가">
              <div className="two-trees" aria-hidden>
                <TreeArt {...PLANT} />
                <TreeArt {...PLANT} shape="자기주도성" />
              </div>
              <h3>친구</h3>
              <WayForm way="friend" onDone={onClose} />
              <p className="hints">친구의 수락 없이 내 둘러보기에만 추가돼요. 나무만 보이고 활동은 보이지 않아요.</p>
            </section>
            <section aria-label="그룹 참여">
              <div className="many-trees" aria-hidden>
                {[30, 60, 44, 75, 50, 34].map((length, i) => (
                  <TreeArt key={i} {...PLANT} length={length} shape={i % 2 ? "자기주도성" : null} />
                ))}
              </div>
              <h3>그룹</h3>
              <WayForm way="join" onDone={onClose} />
              <details>
                <summary>새 그룹 만들기</summary>
                <WayForm way="create" onDone={onClose} />
              </details>
            </section>
          </div>
          <p>
            내 친구 코드: <CopyCode code={friendCode} />
          </p>
        </>
      )}
    </dialog>
  );
}

// 칸 하나와 버튼 하나로 된 입력 줄
function WayForm({ way, onDone }: { way: Way; onDone: () => void }) {
  const [text, setText] = useState("");
  const { busy, error, run } = useSend();
  const { input, button, send } = WAYS[way];
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => send(text), onDone);
      }}
    >
      <label>
        {input}
        <input
          value={text}
          maxLength={way === "create" ? 30 : 12}
          autoComplete="off"
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy || text.trim() === ""}>
        {busy ? "처리하는 중..." : button}
      </button>
    </form>
  );
}

// 환경 설정에서 쓰는 한 칸짜리 입력
export function CodeForm({ onDone }: { onDone?: () => void }) {
  const [way, setWay] = useState<Way>("friend");
  const [text, setText] = useState("");
  const { busy, error, setError, run } = useSend();
  const { input, button, send } = WAYS[way];
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        run(
          () => send(text),
          () => {
            setText("");
            onDone?.();
          },
        );
      }}
    >
      <fieldset className="row">
        <legend>무엇을 할까요?</legend>
        {(Object.keys(WAYS) as Way[]).map((name) => (
          <label key={name} className="inline">
            <input
              type="radio"
              name="way"
              checked={way === name}
              onChange={() => {
                setWay(name);
                setError("");
              }}
            />
            {WAYS[name].label}
          </label>
        ))}
      </fieldset>
      <label>
        {input}
        <input
          value={text}
          maxLength={way === "create" ? 30 : 12}
          autoComplete="off"
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      {way === "friend" && (
        <p className="hints">친구의 수락 없이 내 둘러보기에만 추가됩니다. 나무의 크기와 모양만 보여요.</p>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        {onDone && (
          <button type="button" className="quiet" onClick={onDone}>
            닫기
          </button>
        )}
        <button type="submit" disabled={busy || text.trim() === ""}>
          {busy ? "처리하는 중..." : button}
        </button>
      </div>
    </form>
  );
}
