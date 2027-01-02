import { Suspense } from "react";
import { KakaoLogin } from "@/app/components/kakao-login";
import { Tour } from "@/app/components/tour";
import { findCurrentUserId } from "@/lib/current-user";
import { logError } from "@/lib/log";
import { getProfile } from "@/lib/profile";
import "../login/login.css";
import "./tour.css";

type Search = PageProps<"/tour">["searchParams"];

// 로그인하지 않아도 볼 수 있다. 로그인하지 않은 사람은 중간에 가입하고 돌아온다.
async function TourForVisitor({ searchParams }: { searchParams: Search }) {
  const { step } = await searchParams;
  const userId = await findCurrentUserId().catch((error) => {
    logError("로그인 확인 실패", error);
    return null;
  });
  const profile =
    userId &&
    (await getProfile(userId).catch((error) => {
      logError("내 정보 읽기 실패", error);
      return null;
    }));
  return (
    <Tour
      member={userId !== null}
      resumed={userId !== null && step === "profile"}
      profile={profile || null}
      kakao={<KakaoLogin />}
    />
  );
}

export default function TourPage({ searchParams }: PageProps<"/tour">) {
  return (
    <Suspense fallback={<main className="tour" />}>
      <TourForVisitor searchParams={searchParams} />
    </Suspense>
  );
}
