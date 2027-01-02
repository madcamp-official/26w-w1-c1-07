import { Suspense } from "react";
import { SignupForm } from "@/app/components/signup-form";
import { GUEST_LIMITS } from "@/lib/ai/limit";

type Search = PageProps<"/signup">["searchParams"];

function GuestGuide() {
  return (
    <ul>
      <li>이름, 전화번호, 계정 정보를 받지 않습니다.</li>
      <li>기록은 이 브라우저에서만 열 수 있습니다. 쿠키를 지우거나 30일 동안 쓰지 않으면 되찾을 수 없습니다.</li>
      <li>내 정보에서 언제든 기록을 모두 지우고 나갈 수 있습니다.</li>
      <li>
        일기 저장 {GUEST_LIMITS.diary.max}번, 문서 만들기 {GUEST_LIMITS.document.max}번, 파일 읽기와 추천 같은
        그 밖의 AI {GUEST_LIMITS.other.max}번까지 쓸 수 있습니다.
      </li>
      <li>나중에 내 정보에서 카카오나 전화번호를 연결하면 기록이 그대로 이어집니다.</li>
    </ul>
  );
}

async function Signup({ searchParams }: { searchParams: Search }) {
  const guest = (await searchParams).guest !== undefined;
  return (
    <>
      <h1>{guest ? "게스트로 시작하기" : "약관 동의"}</h1>
      <p>
        {guest
          ? "기록은 이 브라우저에서만 열 수 있습니다. 아래 항목에 모두 동의하면 시작합니다."
          : "본인 확인을 마쳤습니다. 아래 항목에 모두 동의하면 가입이 끝납니다."}
      </p>
      <SignupForm guest={guest} guide={guest && <GuestGuide />} />
    </>
  );
}

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <main className="entrance">
      <Suspense fallback={<p>불러오는 중...</p>}>
        <Signup searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
