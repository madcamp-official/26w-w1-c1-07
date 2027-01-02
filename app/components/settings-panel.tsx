"use client";

import { useState } from "react";
import { useSend } from "@/app/components/use-send";
import { api } from "@/lib/api-client";
import { MAX_TREES } from "@/lib/forest-rules";
import { DECORATIONS, type DecorationId } from "@/lib/tree-rules";

type Props = {
  shapePrivate: boolean;
  treeCount: number;
  decorations: DecorationId[];
  activityCount: number;
};

export function SettingsPanel({ shapePrivate, treeCount, decorations, activityCount }: Props) {
  const { busy, error, run } = useSend();
  const [count, setCount] = useState(String(treeCount));
  const number = Number(count);
  return (
    <>
      <fieldset className="card" disabled={busy}>
        <legend>나무 꾸미기</legend>
        <p className="hints">활동을 모으면 장식이 열립니다. 장식은 나에게만 보입니다.</p>
        {DECORATIONS.map(({ id, name, activities }) => (
          <label key={id} className="inline">
            <input
              type="checkbox"
              checked={decorations.includes(id)}
              disabled={activityCount < activities}
              onChange={(event) =>
                run(() =>
                  api.saveSettings({
                    decorations: event.target.checked
                      ? [...decorations, id]
                      : decorations.filter((other) => other !== id),
                  }),
                )
              }
            />
            {name}
            {activityCount < activities && (
              <span className="hints">활동 {activities}개부터 (지금 {activityCount}개)</span>
            )}
          </label>
        ))}
      </fieldset>
      <fieldset className="card" disabled={busy}>
        <legend>둘러보기</legend>
        <label className="inline">
          <input
            type="checkbox"
            checked={shapePrivate}
            onChange={(event) => run(() => api.saveSettings({ shapePrivate: event.target.checked }))}
          />
          다른 사람에게 내 나무의 모양을 숨기고 기본 모양으로 보여 주기
        </label>
        <div className="row">
          <label>
            한 번에 보이는 친구 나무 수 (1~{MAX_TREES})
            <input
              type="number"
              min={1}
              max={MAX_TREES}
              value={count}
              onChange={(event) => setCount(event.target.value)}
            />
          </label>
          <button
            type="button"
            className="quiet"
            disabled={number === treeCount || !Number.isInteger(number) || number < 1 || number > MAX_TREES}
            onClick={() => run(() => api.saveSettings({ treeCount: number }))}
          >
            저장
          </button>
        </div>
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </>
  );
}

// 코드를 복사하는 버튼
export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <code>{code}</code>{" "}
      <button
        type="button"
        className="quiet"
        onClick={() =>
          navigator.clipboard.writeText(code).then(
            () => setCopied(true),
            () => setCopied(false), // 복사할 수 없으면 코드를 직접 선택하면 된다.
          )
        }
      >
        {copied ? "복사했어요" : "복사"}
      </button>
    </>
  );
}

// 친구를 빼거나 그룹에서 나가는 버튼. 한 번 더 물어본다.
export function LeaveButton({ kind, id, name }: { kind: "friend" | "group"; id: string; name: string }) {
  const [confirming, setConfirming] = useState(false);
  const { busy, error, run } = useSend();
  const label = kind === "friend" ? "빼기" : "나가기";
  return (
    <span>
      {error && <span role="alert">{error} </span>}
      <button
        type="button"
        className={confirming ? "danger" : "quiet"}
        disabled={busy}
        aria-label={`${name} ${label}`}
        onBlur={() => setConfirming(false)}
        onClick={() =>
          confirming
            ? run(() => (kind === "friend" ? api.removeFriend(id) : api.leaveGroup(id)))
            : setConfirming(true)
        }
      >
        {confirming ? `정말 ${label}` : label}
      </button>
    </span>
  );
}
