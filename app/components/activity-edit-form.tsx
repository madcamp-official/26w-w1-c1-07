"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useSend } from "@/app/components/use-send";
import {
  CATEGORIES,
  FIELD_LABELS,
  FIELD_NAMES,
  MAX_FIELD_LENGTH,
  type Category,
  type FieldName,
} from "@/lib/activity-rules";
import { api } from "@/lib/api-client";

type Activity = {
  id: string;
  title: string;
  periodStart: string | null;
  periodEnd: string | null;
  ongoing: boolean;
  skills: string[];
  category: Category | null;
  fields: { id: string; field: FieldName; value: string }[];
};
type Row = { key: string; id: string | null; field: FieldName; value: string };

// activity가 null이면 새 활동을 추가한다. onDone이 없으면 활동 화면으로 돌아간다.
export function ActivityEditForm({ activity, onDone }: { activity: Activity | null; onDone?: () => void }) {
  const router = useRouter();
  const [title, setTitle] = useState(activity?.title ?? "");
  const [periodStart, setPeriodStart] = useState(activity?.periodStart ?? "");
  const [periodEnd, setPeriodEnd] = useState(activity?.periodEnd ?? "");
  const [ongoing, setOngoing] = useState(activity?.ongoing ?? false);
  const [category, setCategory] = useState<Category | null>(activity?.category ?? null);
  const [skills, setSkills] = useState(activity?.skills.join(", ") ?? "");
  // 비어 있는 칸도 한 줄씩 보여 줘서 무엇을 더 쓸 수 있는지 알 수 있게 한다.
  const [rows, setRows] = useState<Row[]>(() =>
    FIELD_NAMES.flatMap((field): Row[] => {
      const saved = activity?.fields.filter((item) => item.field === field) ?? [];
      return saved.length > 0
        ? saved.map((item) => ({ ...item, key: item.id }))
        : [{ key: field, id: null, field, value: "" }];
    }),
  );
  const [confirming, setConfirming] = useState(false);
  const { busy, error, run } = useSend();
  const leave = onDone ?? (() => router.push("/activities"));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = {
      title,
      periodStart: periodStart.trim() || null,
      periodEnd: ongoing ? null : periodEnd.trim() || null,
      ongoing,
      category,
      skills: [...new Set(skills.split(",").map((skill) => skill.trim()))].filter(Boolean),
      fields: rows
        .filter((row) => row.value.trim() !== "")
        .map(({ id, field, value }) => ({ id, field, value })),
      // 있던 칸을 비우면 그 칸을 지운다.
      removedFieldIds: rows.flatMap(({ id, value }) => (id && value.trim() === "" ? [id] : [])),
    };
    run(() => (activity ? api.updateActivity(activity.id, input) : api.createActivity(input)), leave);
  }

  return (
    <form className="activity-form" onSubmit={handleSubmit}>
      <label>
        활동 이름
        <input
          required
          maxLength={200}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>
      <div className="period">
        <label>
          시작
          <input
            value={periodStart}
            placeholder="예: 2026-10 또는 2026-10-05"
            onChange={(event) => setPeriodStart(event.target.value)}
          />
        </label>
        <label>
          끝
          <input
            value={ongoing ? "" : periodEnd}
            disabled={ongoing}
            placeholder={ongoing ? "진행 중" : "예: 2026-11"}
            onChange={(event) => setPeriodEnd(event.target.value)}
          />
        </label>
        <label className="inline">
          <input
            type="checkbox"
            checked={ongoing}
            onChange={(event) => setOngoing(event.target.checked)}
          />
          진행 중
        </label>
      </div>
      {rows.map((row) => (
        <label key={row.key}>
          {FIELD_LABELS[row.field]}
          <textarea
            rows={2}
            maxLength={MAX_FIELD_LENGTH}
            value={row.value}
            placeholder="비워 두어도 됩니다"
            onChange={(event) =>
              setRows(
                rows.map((item) =>
                  item.key === row.key ? { ...item, value: event.target.value } : item,
                ),
              )
            }
          />
        </label>
      ))}
      <label>
        종류
        <select
          value={category ?? ""}
          onChange={(event) =>
            setCategory(CATEGORIES.find((name) => name === event.target.value) ?? null)
          }
        >
          <option value="">자동으로 정하기</option>
          {CATEGORIES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <label>
        기술 (쉼표로 구분)
        <input value={skills} onChange={(event) => setSkills(event.target.value)} />
      </label>

      {error && <p role="alert">{error}</p>}
      {confirming && activity ? (
        <div className="actions">
          <span>일기와 이미 만든 문서는 남고, 활동만 지워집니다. 되돌릴 수 없습니다. 삭제할까요?</span>
          <button type="button" className="quiet" disabled={busy} onClick={() => setConfirming(false)}>
            취소
          </button>
          <button
            type="button"
            className="danger"
            disabled={busy}
            onClick={() => run(() => api.deleteActivity(activity.id), leave)}
          >
            삭제
          </button>
        </div>
      ) : (
        <div className="actions">
          {activity && (
            <button type="button" className="quiet" disabled={busy} onClick={() => setConfirming(true)}>
              삭제
            </button>
          )}
          <button type="button" className="quiet" disabled={busy} onClick={leave}>
            취소
          </button>
          <button type="submit" disabled={busy || title.trim() === ""}>
            {busy ? "저장하는 중..." : "저장"}
          </button>
        </div>
      )}
    </form>
  );
}
