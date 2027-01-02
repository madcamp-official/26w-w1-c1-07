import { Suspense } from "react";
import { ForgetContact } from "@/app/components/contact";
import { DevLogin } from "@/app/components/dev-login";
import { Fairy } from "@/app/components/fairy";
import { KakaoLogin } from "@/app/components/kakao-login";
import { StartWays } from "@/app/components/start-ways";
import { getLoginMessage } from "@/lib/login-rules";

type Search = PageProps<"/login">["searchParams"];

async function Message({ searchParams }: { searchParams: Search }) {
  const message = getLoginMessage((await searchParams).message);
  return message && <p role="alert">{message}</p>;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="entrance start">
      <header>
        <h1>choroc</h1>
        <p>하루의 기록이 나의 숲이 되도록</p>
      </header>
      <section className="tour-invite">
        <Fairy className="invite-fairy" flying sizes="110px" />
        <div>
          <p>안녕! 나는 이 숲을 돌보는 요정, 초롱이야. 처음이면 같이 둘러볼래?</p>
          <a className="button-link" href="/tour">
            숲 구경하기
          </a>
        </div>
      </section>
      <Suspense>
        <Message searchParams={searchParams} />
      </Suspense>
      <StartWays kakao={<KakaoLogin />} />
      <section className="demo-entrance">
        <a className="demo-button" href="/signup?demo">
          예시 계정으로 둘러보기
        </a>
        <p className="hints">2026년 한 해의 일기와 완성된 이력서, 포트폴리오가 들어 있는 체험용 계정입니다.</p>
      </section>
      <p className="hints">로그인 정보는 본인인지 확인하는 데만 쓰고, 되돌릴 수 없는 값으로 바꿔 보관합니다.</p>
      <p className="hints">
        <a href="/terms">이용약관</a> · <a href="/privacy">개인정보 처리방침</a>
      </p>
      <ForgetContact />
      {process.env.NODE_ENV === "development" && <DevLogin />}
    </main>
  );
}
