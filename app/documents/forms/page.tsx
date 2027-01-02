import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { FormUpload } from "@/app/components/form-upload";
import { getCurrentUserId } from "@/lib/current-user";
import { formatDateTime } from "@/lib/format";
import { listForms } from "@/lib/forms/forms";
import { getProfile } from "@/lib/profile";

const STATUS = { reading: "채우는 중", done: "완성", failed: "채우지 못함" };

async function Forms() {
  await connection();
  const userId = await getCurrentUserId();
  const [profile, forms] = await Promise.all([getProfile(userId), listForms(userId)]);
  return (
    <>
      <FormUpload defaultJob={profile.targetJob} />
      <h2>올린 양식</h2>
      {forms.length === 0 && <p>아직 올린 양식이 없습니다.</p>}
      <ul className="diary-list">
        {forms.map(({ id, name, company, targetJob, status, createdAt }) => (
          <li key={id}>
            <h3>
              <Link href={`/documents/forms/${id}`}>{name}</Link>
            </h3>
            <p className="written-at">
              {[company, targetJob, formatDateTime(createdAt), STATUS[status]].filter(Boolean).join(" · ")}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function FormsPage() {
  return (
    <main>
      <h1>가지고 있는 양식 채우기</h1>
      <p>
        회사나 학교에서 받은 지원서 양식을 올리면 빈칸을 찾아 채웁니다. 양식에 있던 글과 모양은 그대로
        둡니다.
      </p>
      <Suspense fallback={<p>불러오는 중...</p>}>
        <Forms />
      </Suspense>
      <p>
        <Link href="/documents/papers">내 서류로 돌아가기</Link>
      </p>
    </main>
  );
}
