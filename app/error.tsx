"use client";

// 화면을 만들다 오류가 나면 대신 보여 준다.
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main>
      <p role="alert">화면을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
      <button type="button" onClick={reset}>
        다시 시도
      </button>
    </main>
  );
}
