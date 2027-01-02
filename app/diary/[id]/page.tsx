import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Attachments } from "@/app/components/attachments";
import { DiaryItem } from "@/app/components/diary-item";
import { listAnalyses } from "@/lib/analysis";
import { MAX_ATTACHMENTS, listAttachments } from "@/lib/attachments";
import { getCurrentUserId } from "@/lib/current-user";
import { getDiary } from "@/lib/diaries";
import { formatDateTime } from "@/lib/format";
import { isId } from "@/lib/http";

async function DiaryView({ params }: { params: PageProps<"/diary/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const diary = isId(id) ? await getDiary(await getCurrentUserId(), id) : null;
  // 이 화면에서 일기를 지운 직후에도 여기로 오므로, 오류 화면 대신 안내를 보여 준다.
  if (!diary) return <p>없거나 지운 일기입니다.</p>;
  const [analyses, files] = await Promise.all([listAnalyses([id]), listAttachments([id])]);
  return (
    <>
      <ul className="diary-list">
        <DiaryItem
          id={id}
          content={diary.content}
          writtenAt={formatDateTime(diary.createdAt)}
          edited={diary.updatedAt.getTime() > diary.createdAt.getTime()}
          analysis={analyses.get(id) ?? null}
        />
      </ul>
      <Attachments diaryId={id} files={files.get(id) ?? []} max={MAX_ATTACHMENTS} />
    </>
  );
}

export default function DiaryPage({ params }: PageProps<"/diary/[id]">) {
  return (
    <main>
      <h1>일기</h1>
      <Suspense fallback={<p>일기를 불러오는 중...</p>}>
        <DiaryView params={params} />
      </Suspense>
      <p>
        <Link href="/diaries">책장으로 가기</Link>
      </p>
    </main>
  );
}
