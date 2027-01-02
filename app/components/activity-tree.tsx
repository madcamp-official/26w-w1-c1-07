"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ActivityEditForm } from "@/app/components/activity-edit-form";
import { FIELD_LABELS, formatPeriod, getReadiness, type Category, type FieldName } from "@/lib/activity-rules";
import { growBranches, type Twig } from "@/lib/branch-rules";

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

const line = ({ from, bend, to }: Twig) =>
  `M${from.x.toFixed(1)} ${from.y.toFixed(1)}Q${bend.x.toFixed(1)} ${bend.y.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;

// 다섯 가지에 활동이 잎으로 달린다. 잎을 누르면 작은 탭이, 깃펜을 누르면 고치는 큰 탭이 열린다.
export function ActivityTree({ activities }: { activities: Activity[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  useLayoutEffect(
    () => () => {
      setPicked(null);
      setEditing(false);
    },
    [],
  );
  const { trunk, branches, box } = growBranches([...activities].reverse()); // 먼저 모은 활동부터 단다.
  const activity = activities.find(({ id }) => id === picked);
  const spot = branches.flatMap(({ leaves }) => leaves).find(({ id }) => id === picked);
  const close = () => {
    setPicked(null);
    setEditing(false);
  };
  const percent = (value: number) => `${(value * 100).toFixed(2)}%`;
  const thick = 13 + Math.min(14, activities.length * 0.6);

  return (
    <div className="activity-tree" onKeyDown={(event) => event.key === "Escape" && !editing && close()}>
      <svg
        viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
        role="group"
        aria-label={`활동 나무, 잎 ${activities.length}개`}
        onClick={close}
      >
        <defs>
          <pattern id="bark-grain" width="24" height="47" patternUnits="userSpaceOnUse">
            <rect width="24" height="47" fill="#95633e"/>
            <path d="M4 0Q9 20 4 47M18 0Q12 22 18 47" fill="none" stroke="#653c2a" opacity=".4" strokeWidth="3"/>
            <path d="M10 6L11 29M20 20L21 40" stroke="#fad89c" opacity=".4"/>
          </pattern>
        </defs>
        <ellipse className="soil" cx="0" cy="8" rx={170 + trunk * 0.5} ry="34" />
        <path
          className="bark"
          d={`M${-thick * 1.5} 10Q${-thick * 0.7} ${-trunk * 0.4} ${-thick * 0.45} ${-trunk}H${thick * 0.45}Q${thick * 0.7} ${-trunk * 0.4} ${thick * 1.5} 10Z`}
        />
        {branches.map(({ name, main, twigs }) => (
          <g key={name} className="wood">
            <path d={line(main)} strokeWidth={main.width} />
            {twigs.map((twig, i) => (
              <path key={i} d={line(twig)} strokeWidth={twig.width} />
            ))}
          </g>
        ))}
        {branches.flatMap(({ leaves }) =>
          leaves.map(({ id, x, y, turn }, i) => {
            const title = activities.find((item) => item.id === id)?.title ?? "";
            return (
              <g
                key={id}
                role="button"
                tabIndex={0}
                aria-label={title}
                aria-expanded={picked === id}
                className={`leaf tone${i % 4}`}
                transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)})`}
                onPointerEnter={() => setHovered(id)}
                onPointerLeave={() => setHovered(null)}
                onFocus={() => setHovered(id)}
                onBlur={() => setHovered(null)}
                onClick={(event) => {
                  event.stopPropagation();
                  setPicked(id);
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  setPicked(id);
                }}
              >
                <circle className="halo" cx="21" r="34" />
                <path className="blade" d={[
                  "M0 0Q16 -32 44 0Q21 32 0 0Z",
                  "M0 0C11 -23 28 -14 44 -5Q35 27 0 0Z",
                  "M0 0Q0 -20 24 -14L44 0L27 13Q5 18 0 0Z",
                  "M0 0L9 -11L14 -9L19 -16L30 -10L32 -12L44 0Q20 30 0 0Z"
                ][i%4]} />
                <path d="M2 0Q12 -20 39 -2Z" fill="#fff9cc45" />
                <path className="vein" fill="none" d="M2 0L37 -1M14 0L19 7M22 0L29 -7" />
              </g>
            );
          }),
        )}
        {branches.map(({ name, count, sign }) => (
          <g key={name} className="sign" transform={`translate(${sign.x.toFixed(1)} ${sign.y.toFixed(1)})`}>
            <rect x="-72" y="-17" width="144" height="34" rx="5" />
            <text textAnchor="middle" y="6">
              {name} {count}
            </text>
          </g>
        ))}
      </svg>
      <p className="leaf-name" aria-hidden>
        {activities.find(({ id }) => id === (hovered ?? picked))?.title ?? "잎에 커서를 올리면 활동 이름이 보여요."}
      </p>
      {activity && spot && !editing && (
        <LeafCard
          activity={activity}
          style={{
            left: `clamp(0px, calc(${percent((spot.x - box.x) / box.width)} - 160px), calc(100% - 320px))`,
            ...((spot.y - box.y) / box.height > 0.5
              ? { bottom: percent(1 - (spot.y - box.y - 30) / box.height) }
              : { top: percent((spot.y - box.y + 34) / box.height) }),
          }}
          onClose={close}
          onEdit={() => setEditing(true)}
        />
      )}
      {activity && editing && (
        <EditSheet title={activity.title} onClose={() => setEditing(false)}>
          <ActivityEditForm activity={activity} onDone={close} />
        </EditSheet>
      )}
    </div>
  );
}

type CardProps = { activity: Activity; style: React.CSSProperties; onClose: () => void; onEdit: () => void };

// 잎 옆에 뜨는 작은 탭
function LeafCard({ activity, style, onClose, onEdit }: CardProps) {
  const { title, category, skills, fields } = activity;
  const { message, missing } = getReadiness(activity);
  return (
    <section key={activity.id} className="leaf-card" style={style} role="dialog" aria-label={`${title} 정보`}>
      <div className="between">
        <h2>
          {title}{" "}
          <button type="button" className="bare quill" aria-label={`${title} 고치기`} onClick={onEdit}>
            <Quill />
          </button>
        </h2>
        <button type="button" className="bare quill" aria-label="닫기" onClick={onClose}>
          ×
        </button>
      </div>
      <p className="hints">{[category ?? "종류를 정하는 중", formatPeriod(activity), ...skills].join(" · ")}</p>
      <dl>
        {fields.slice(0, 4).map(({ id, field, value }) => (
          <div key={id}>
            <dt>{FIELD_LABELS[field]}</dt>
            <dd>{value.length > 70 ? `${value.slice(0, 70)}…` : value}</dd>
          </div>
        ))}
      </dl>
      <p className="hints">
        {message}
        {missing.length > 0 && `. 더 쓰면 좋은 칸: ${missing.join(", ")}`}
      </p>
    </section>
  );
}

function Quill() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M5 17Q4 7 21 2L19 10L15 11L18 12Q13 18 5 17Z" />
      <path d="M3 22L9 13L17 6M9 13L13 13M4 21H14" fill="none"/>
    </svg>
  );
}

// 깃펜을 누르면 화면 가운데에 크게 펼쳐지는 탭
function EditSheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog ref={dialog} className="edit-sheet" aria-label={`${title} 고치기`} onCancel={onClose}>
      <h2>활동 고치기</h2>
      {children}
    </dialog>
  );
}
