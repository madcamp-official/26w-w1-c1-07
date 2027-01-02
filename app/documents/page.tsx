import { logError } from "@/lib/log";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { DocForm } from "@/app/components/document-form";
import { DocListItem } from "@/app/components/document-list";
import { getCurrentUserId } from "@/lib/current-user";
import { listActivities } from "@/lib/activities";
import { findSimilar } from "@/lib/activity-rules";
import { docLabel } from "@/lib/document-rules";
import { formatDateTime } from "@/lib/format";
import { EMPTY_PROFILE } from "@/lib/profile-rules";
import { getProfile } from "@/lib/profile";
import { listDocuments } from "@/lib/documents";

async function NewDoc() {
  await connection();
  // 내 정보를 읽지 못해도 문서는 만들 수 있다.
  const profile = await getCurrentUserId().then(getProfile).catch(() => EMPTY_PROFILE);
  return <DocForm defaultJob={profile.targetJob} />;
}

// 같은 활동이 두 번 들어가지 않도록, 이름이 비슷한 활동을 미리 알린다.
async function SimilarActivities() {
  await connection();
  const pairs = findSimilar(await listActivities(await getCurrentUserId()));
  if (pairs.length === 0) return null;
  return (
    <div className="card">
      <p>비슷한 활동이 있습니다. 같은 활동이면 하나를 지우거나 이름을 다르게 고쳐 주세요.</p>
      <ul className="evidence">
        {pairs.slice(0, 10).map((pair) => (
          <li key={pair.map(({ id }) => id).join("-")}>
            {pair.map(({ id, title }, i) => (
              <span key={id}>
                {i > 0 && " / "}
                <Link href={`/activities/${id}`}>{title}</Link>
              </span>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}

async function DocList() {
  await connection();
  const documents = await getCurrentUserId()
    .then(listDocuments)
    .catch((error) => {
      logError("문서 목록 읽기 실패", error);
      return null;
    });
  if (!documents) {
    return <p role="alert">목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>;
  }
  if (documents.length === 0) return <p>아직 만든 문서가 없습니다.</p>;
  return (
    <ul className="diary-list">
      {documents.map((doc) => (
        <DocListItem
          key={doc.id}
          id={doc.id}
          title={[docLabel(doc), doc.company, doc.targetJob].filter(Boolean).join(" · ")}
          createdAt={formatDateTime(doc.createdAt)}
          status={doc.status}
          outdated={doc.outdated}
          needsCheck={doc.needsCheck}
        />
      ))}
    </ul>
  );
}

export default function DocumentsPage() {
  return (
    <main>
      <h1>문서</h1>
      <p>모은 활동으로 문서를 만듭니다. 부족한 내용은 만드는 중에 여쭤볼게요.</p>
      <Suspense fallback={<p>불러오는 중...</p>}>
        <NewDoc />
      </Suspense>
      <p>
        <Link href="/documents/companies">여러 기업의 문서 한꺼번에 만들기</Link>
        {" · "}
        <Link href="/documents/forms">가지고 있는 양식 채우기</Link>
      </p>
      <Suspense>
        <SimilarActivities />
      </Suspense>
      <h2>만든 문서</h2>
      <Suspense fallback={<p>목록을 불러오는 중...</p>}>
        <DocList />
      </Suspense>
    </main>
  );
}
