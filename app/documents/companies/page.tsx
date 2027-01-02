import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CompanyForm } from "@/app/components/company-form";
import { getCurrentUserId } from "@/lib/current-user";
import { getProfile } from "@/lib/profile";

async function NewDocs() {
  await connection();
  const { targetJob } = await getProfile(await getCurrentUserId());
  return <CompanyForm defaultJob={targetJob} />;
}

export default function CompaniesPage() {
  return (
    <main>
      <h1>여러 기업의 문서 만들기</h1>
      <p>
        기업마다 어울리는 활동을 골라 따로 씁니다. 중간에 질문하지 않고 모은 활동만으로 쓰며, 하나가
        실패해도 나머지는 완성됩니다.
      </p>
      <Suspense fallback={<p>불러오는 중...</p>}>
        <NewDocs />
      </Suspense>
      <p>
        <Link href="/documents/papers">내 서류로 돌아가기</Link>
      </p>
    </main>
  );
}
