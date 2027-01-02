import { Suspense } from "react";
import { Tour } from "@/app/components/tour";
import { findCurrentUserId } from "@/lib/current-user";
import { logError } from "@/lib/log";
import "./tour.css";

// 로그인하지 않아도 볼 수 있다. 로그인했는지에 따라 구경을 마친 뒤 가는 곳만 다르다.
async function TourForVisitor() {
  const userId = await findCurrentUserId().catch((error) => {
    logError("로그인 확인 실패", error);
    return null;
  });
  return <Tour member={userId !== null} />;
}

export default function TourPage() {
  return (
    <Suspense fallback={<main className="tour" />}>
      <TourForVisitor />
    </Suspense>
  );
}
