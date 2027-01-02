import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { ForgetContact } from "@/app/components/contact";
import { DevLogin } from "@/app/components/dev-login";
import { PhoneLogin } from "@/app/components/phone-login";
import fairy from "@/app/paper/fairy.webp";
import { isKakaoReady } from "@/lib/kakao";
import { getLoginMessage } from "@/lib/login-rules";

type Search = PageProps<"/login">["searchParams"];

async function Message({ searchParams }: { searchParams: Search }) {
  const message = getLoginMessage((await searchParams).message);
  return message && <p role="alert">{message}</p>;
}

async function KakaoLogin() {
  await connection(); // 서버를 켤 때의 설정을 읽는다.
  if (!isKakaoReady()) return <p className="hints">카카오 로그인은 아직 준비 중입니다.</p>;
  return (
    // 화면이 아니라 API로 가는 주소이므로 미리 불러오지 않는 a 태그를 쓴다.
    <a className="kakao-button" href="/api/auth/kakao">
      카카오 로그인
    </a>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="entrance">
      <h1>choroc</h1>
      <p>하루의 기록이 나의 숲이 되도록</p>
      <section className="tour-invite">
        <Image src={fairy} alt="숲의 요정 초롱" loading="eager" sizes="110px" />
        <div>
          <p>안녕! 나는 이 숲을 돌보는 요정, 초롱이야. 처음이면 같이 둘러볼래?</p>
          <a className="button-link" href="/tour">
            숲 구경하기
          </a>
        </div>
      </section>
      <p>일기를 쓰면 이력서와 포트폴리오가 됩니다. 처음이면 바로 가입으로 이어집니다.</p>
      <Suspense>
        <Message searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<p>불러오는 중...</p>}>
        <KakaoLogin />
      </Suspense>
      <PhoneLogin />
      <section className="demo-entrance">
        <a className="demo-button" href="/signup?demo">
          예시 계정으로 둘러보기
        </a>
        <p className="hints">2026년 한 해의 일기와 완성된 이력서, 포트폴리오가 들어 있는 체험용 계정입니다.</p>
      </section>
      <p>
        <a href="/signup?guest">로그인하지 않고 게스트로 시작하기</a>
      </p>
      <p className="hints">
        카카오 회원 번호와 전화번호는 본인인지 확인하는 데만 쓰고, 되돌릴 수 없는 값으로 바꿔 저장합니다.
      </p>
      <p className="hints">
        <a href="/terms">이용약관</a> · <a href="/privacy">개인정보 처리방침</a>
      </p>
      <ForgetContact />
      {process.env.NODE_ENV === "development" && <DevLogin />}
    </main>
  );
}
