import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { DocBody } from "@/app/components/document-body";
import { DocProgress, DocRetry } from "@/app/components/document-progress";
import { DocQuestions } from "@/app/components/document-questions";
import { DocKeywords, DocSync } from "@/app/components/document-tools";
import { DownloadButton } from "@/app/components/download-button";
import { docFileUrl } from "@/lib/api-client";
import { getCurrentUserId } from "@/lib/current-user";
import { getDocFacts } from "@/lib/document-facts";
import { docLabel, needsPeriod } from "@/lib/document-rules";
import { getDoc } from "@/lib/documents";
import { EXPORT_FORMATS, type ExportFormat } from "@/lib/export/blocks";
import { isId } from "@/lib/http";
import { getTraits } from "@/lib/traits";

async function DocDetail({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!isId(id)) notFound();
  const userId = await getCurrentUserId();
  const doc = await getDoc(userId, id);
  if (!doc) notFound();

  const missing = doc.items.some((item) => item.content === null && item.sentences.length === 0);
  const problemCount = doc.items
    .filter((item) => item.content === null)
    .reduce((sum, item) => sum + item.sentences.filter((s) => s.problem).length, 0);

  const undated = doc.items.filter(needsPeriod);
  const toSync = doc.items.filter((item) => item.outdated && !item.draft).length;
  const done = doc.status === "done";
  const facts = done ? await getDocFacts(userId, doc) : null;
  const suggestions =
    done && doc.type === "resume"
      ? (await getTraits(userId)).scores
          // 직무 적합성은 기업이 쓰는 역량의 이름이 아니므로 권하지 않는다.
          .filter(({ trait, points }) => trait !== "직무 적합성" && points > 0)
          .sort((a, b) => b.points - a.points)
          .slice(0, 3)
      : [];

  return (
    <>
      <h1>
        {[doc.company, doc.targetJob].filter(Boolean).join(" · ")} {docLabel(doc)}
      </h1>
      {doc.hasPosting && <p className="hints">붙여 넣은 채용 공고에 맞춰 활동을 골랐습니다.</p>}
      {(doc.status === "planning" || doc.status === "writing") && (
        <DocProgress status={doc.status} />
      )}
      {doc.status === "failed" && (
        <DocRetry id={id} message="문서를 만들지 못했습니다. 답변은 저장되어 있어요." />
      )}
      {doc.status === "asking" && <DocQuestions id={id} questions={doc.questions} />}
      {facts && (
        <>
          <p>
            {problemCount > 0
              ? `확인이 필요한 문장이 ${problemCount}개 있습니다. 제출하기 전에 고쳐 주세요.`
              : "모든 문장이 기록과 맞는지 확인했습니다. 제출하기 전에 한 번 더 읽어 주세요."}
          </p>
          {toSync > 0 && <DocSync id={id} count={toSync} />}
          {doc.notice && <p role="alert">{doc.notice}</p>}
          {undated.length > 0 && (
            <div className="check">
              <p>확인 필요: 기간을 모르는 활동이 있습니다.</p>
              <ul className="evidence">
                {undated.map((item) => (
                  <li key={item.id}>
                    {item.activityId ? (
                      <Link href={`/activities/${item.activityId}`}>{item.title} 기간 고치기</Link>
                    ) : (
                      item.title
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {facts.koreanNames.length > 0 && (
            <p className="check">
              확인 필요: 영어로 바꾸지 않은 이름이 있습니다. 공식 영문 이름을 확인해 파일에서 고쳐 주세요.{" "}
              {facts.koreanNames.slice(0, 20).join(", ")}
            </p>
          )}
          {suggestions.length > 0 && (
            <DocKeywords
              id={id}
              chosen={doc.keywords}
              suggestions={suggestions.map(({ trait, activities }) => ({
                trait,
                activities: activities.slice(0, 3).map(({ title }) => title),
              }))}
            />
          )}
          {missing && <DocRetry id={id} message="쓰지 못한 항목이 있습니다." />}
          <DocBody doc={doc} facts={facts} />
          <div className="actions">
            {Object.entries(EXPORT_FORMATS).map(([format, label]) => (
              <DownloadButton
                key={format}
                url={docFileUrl(id, format as ExportFormat)}
                label={`${label}로 저장`}
              />
            ))}
          </div>
        </>
      )}
    </>
  );
}

export default function DocPage({ params }: PageProps<"/documents/[id]">) {
  return (
    <main>
      <Suspense fallback={<p>문서를 불러오는 중...</p>}>
        <DocDetail params={params} />
      </Suspense>
      <p>
        <Link href="/documents/papers">내 서류로 돌아가기</Link>
      </p>
    </main>
  );
}
