import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { LegalPage } from "@/app/components/legal-page";
import { PRIVACY_POLICY } from "@/lib/terms";

export const metadata: Metadata = { title: "개인정보 처리방침 | 초록" };

// 이메일을 코드에 적지 않고 서버의 환경 변수에서 읽는다.
async function Contact() {
  await connection();
  const email = process.env.CONTACT_EMAIL;
  return <p>문의: {email ? <a href={`mailto:${email}`}>{email}</a> : "문의처를 준비하고 있습니다."}</p>;
}

export default function PrivacyPage() {
  return (
    <LegalPage title="개인정보 처리방침" sections={PRIVACY_POLICY}>
      <section>
        <h2>12. 개인정보 문의</h2>
        <p>개인정보에 관한 질문, 요청, 불만은 초록 팀 개인정보 담당이 처리합니다.</p>
        <Suspense fallback={<p>불러오는 중...</p>}>
          <Contact />
        </Suspense>
      </section>
    </LegalPage>
  );
}
