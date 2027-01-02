import type { ReactNode } from "react";

// open: 펼쳐짐, closing: 덮는 중, shelving: 책장으로 날아가는 중
export type BookPhase = "open" | "closing" | "shelving";

// month: 1부터 12까지. 달마다 표지와 펼친 면의 그림이 다르다(months.css).
// rightKey: 오른쪽 내용이 바뀌었음을 알린다. 값이 달라지면 맨 위부터 다시 보여 준다.
type Props = {
  month: number;
  label: string;
  left: ReactNode;
  right: ReactNode;
  rightKey?: string;
  phase?: BookPhase;
};

// 펼친 책 한 권. 나타날 때 표지가 넘어가며 펼쳐진다(book.css).
export function OpenBook({ month, label, left, right, rightKey, phase = "open" }: Props) {
  return (
    <section className="open-book" data-month={month} aria-label={label} data-phase={phase}>
      <div className="book-body">
        <div key={rightKey} className="book-page book-right">{right}</div>
        <div className="book-page book-left">{left}</div>
        <div className="book-cover" aria-hidden>
          <strong>{month}월</strong>
        </div>
      </div>
    </section>
  );
}
