import Link from "next/link";

// 이틀 넘게 쉬었을 때의 알림
export function RestReminder({ days }: { days: number }) {
  if (days < 2) return null;
  return (
    <p className="card" role="status">
      <span>
        {days}일째 쉬고 있어요. 한 줄이라도 좋으니 <Link href="/?write=1">오늘 이야기를 들려주세요.</Link>
      </span>
    </p>
  );
}
