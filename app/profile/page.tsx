import { logError } from "@/lib/log";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AccountPanel } from "@/app/components/account-panel";
import { ContactForm } from "@/app/components/contact";
import { ProfileForm } from "@/app/components/profile-form";
import { getAccount } from "@/lib/accounts";
import { getCurrentUserId } from "@/lib/current-user";
import { isKakaoReady } from "@/lib/kakao";
import { getLoginMessage } from "@/lib/login-rules";
import { getProfile } from "@/lib/profile";

async function ProfileContent() {
  await connection();
  const profile = await getCurrentUserId()
    .then(getProfile)
    .catch((error) => {
      logError("내 정보 읽기 실패", error);
      return null;
    });
  // 읽지 못했을 때 빈 칸을 보여 주면, 저장할 때 원래 내용이 지워질 수 있다.
  if (!profile) return <p role="alert">내 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>;
  return <ProfileForm profile={profile} />;
}

type Search = PageProps<"/profile">["searchParams"];

async function AccountContent({ searchParams }: { searchParams: Search }) {
  await connection();
  const message = getLoginMessage((await searchParams).message);
  const account = await getCurrentUserId()
    .then(getAccount)
    .catch((error) => {
      logError("계정 읽기 실패", error);
      return null;
    });
  if (!account) return <p role="alert">계정을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>;
  return <AccountPanel {...account} message={message} kakaoReady={isKakaoReady()} />;
}

export default function ProfilePage({ searchParams }: PageProps<"/profile">) {
  return (
    <main>
      <h1>내 정보</h1>
      <p>이력서와 포트폴리오에 들어갑니다. 이름과 연락처는 AI에게 보내지 않고, 학력과 이력은 영문
        문서나 가져온 양식을 만들 때만 보냅니다. 모르는 칸은 비워 두어도 됩니다.</p>
      <ContactForm />
      <Suspense fallback={<p>내 정보를 불러오는 중...</p>}>
        <ProfileContent />
      </Suspense>
      <h2>계정</h2>
      <Suspense fallback={<p>계정을 불러오는 중...</p>}>
        <AccountContent searchParams={searchParams} />
      </Suspense>
      <p>
        <Link href="/terms">이용약관</Link> · <Link href="/privacy">개인정보 처리방침</Link>
      </p>
    </main>
  );
}
