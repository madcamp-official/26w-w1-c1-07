"use client";

import { useLayoutEffect, useRef } from "react";
import { DocForm } from "@/app/components/document-form";

// 서류 목록의 첫 장. 누르면 새 서류를 만드는 창이 열린다.
export function NewPaper({ defaultJob }: { defaultJob: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // 새 서류로 옮겨 간 뒤 돌아왔을 때 창이 떠 있지 않게 한다.
  useLayoutEffect(() => {
    const element = dialog.current;
    return () => element?.close();
  }, []);
  return (
    <>
      <button type="button" className="paper-sheet new" onClick={() => dialog.current?.showModal()}>
        <b aria-hidden>+</b>새로 만들기
      </button>
      <dialog ref={dialog} className="new-paper" aria-labelledby="new-paper-title">
        <div className="between">
          <h2 id="new-paper-title">새 서류 만들기</h2>
          <button type="button" className="quiet" onClick={() => dialog.current?.close()}>
            닫기
          </button>
        </div>
        <DocForm defaultJob={defaultJob} />
      </dialog>
    </>
  );
}
