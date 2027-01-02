import { Suspense } from "react";
import { SignupForm, type SignupKind } from "@/app/components/signup-form";
import { GUEST_LIMITS } from "@/lib/ai/limit";

type Search = PageProps<"/signup">["searchParams"];

function GuestGuide({ demo }: { demo: boolean }) {
  return (
    <ul>
      {demo && (
        <>
          <li>일기에 나오는 사람, 학교, 회사는 모두 지어낸 것입니다.</li>
          <li>누를 때마다 나만의 사본이 생깁니다. 고치거나 지워도 다른 사람의 예시 계정은 그대로입니다.</li>
        </>
      )}
      <li>이름, 전화번호, 계정 정보를 받지 않습니다.</li>
      <li>기록은 이 브라우저에서만 열 수 있습니다. 쿠키를 지우거나 30일 동안 쓰지 않으면 되찾을 수 없습니다.</li>
      <li>내 정보에서 언제든 기록을 모두 지우고 나갈 수 있습니다.</li>
      <li>
        일기 저장 {GUEST_LIMITS.diary.max}번, 문서 만들기 {GUEST_LIMITS.document.max}번, 파일 읽기와 추천 같은
        그 밖의 AI {GUEST_LIMITS.other.max}번까지 쓸 수 있습니다.
      </li>
      <li>나중에 내 정보에서 아이디를 만들거나 카카오, 전화번호를 연결하면 기록이 그대로 이어집니다.</li>
    </ul>
  );
}

const INTRO: Record<SignupKind, { title: string; text: string }> = {
  member: { title: "약관 동의", text: "거의 다 왔어요. 아래 항목에 모두 동의하면 가입이 끝납니다." },
  guest: {
    title: "게스트로 시작하기",
    text: "기록은 이 브라우저에서만 열 수 있습니다. 아래 항목에 모두 동의하면 시작합니다.",
  },
  demo: {
    title: "예시 계정으로 둘러보기",
    text: "2026년의 일기와 활동, 완성된 서류를 미리 채워 둔 계정입니다. 아래 항목에 모두 동의하면 시작합니다.",
  },
};

async function Signup({ searchParams }: { searchParams: Search }) {
  const asked = await searchParams;
  const kind: SignupKind = asked.demo !== undefined ? "demo" : asked.guest !== undefined ? "guest" : "member";
  return (
    <>
      <h1>{INTRO[kind].title}</h1>
      <p>{INTRO[kind].text}</p>
      <SignupForm kind={kind} guide={kind !== "member" && <GuestGuide demo={kind === "demo"} />} />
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
