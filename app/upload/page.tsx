import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { UploadForm } from "@/app/components/upload-form";
import { UploadItem } from "@/app/components/upload-item";
import { getCurrentUserId } from "@/lib/current-user";
import { listUploads } from "@/lib/uploads";

async function Uploads({ searchParams }: { searchParams: PageProps<"/upload">["searchParams"] }) {
  await connection();
  const [uploads, { welcome }] = await Promise.all([
    getCurrentUserId().then((userId) => listUploads(userId)),
    searchParams,
  ]);
  return (
    <>
      {welcome !== undefined && (
        <p className="card">
          가지고 있는 이력서나 포트폴리오를 올리면 활동과 내 정보를 미리 채워 드려요.{" "}
          <Link href="/?write=1">건너뛰고 일기 쓰기</Link>
        </p>
      )}
      <ul className="diary-list">
        {uploads.map((upload) => (
          <UploadItem key={upload.id} upload={upload} />
        ))}
      </ul>
    </>
  );
}

export default function UploadPage({ searchParams }: PageProps<"/upload">) {
  return (
    <main>
      <h1>파일에서 활동 찾기</h1>
      <p>
        상장, 수료증, 어학 성적표, 이력서, 포트폴리오를 올려 주세요. 파일이 없으면{" "}
        <Link href="/activities/new">활동을 직접 입력</Link>할 수 있습니다. 올린 파일의 내용은 AI가 읽습니다.
      </p>
      <UploadForm />
      <Suspense fallback={<p>올린 파일을 불러오는 중...</p>}>
        <Uploads searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
