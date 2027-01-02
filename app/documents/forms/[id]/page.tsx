import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { FormActions, FormEditor, FormProgress } from "@/app/components/form-editor";
import { getCurrentUserId } from "@/lib/current-user";
import { getForm } from "@/lib/forms/forms";
import { isId } from "@/lib/http";

async function FormView({ params }: { params: PageProps<"/documents/forms/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const form = isId(id) ? await getForm(await getCurrentUserId(), id) : null;
  if (!form) return <p>없거나 지운 양식입니다.</p>;
  const { name, status, message, fields } = form;
  const checks = fields.filter(({ problem }) => problem).length;
  return (
    <>
      <h1>{name}</h1>
      {status === "reading" && <FormProgress />}
      {status === "done" && (
        <>
          <p>
            {fields.length}칸을 찾았습니다.
            {checks > 0 && ` 그중 ${checks}칸은 확인이 필요합니다. 비워 둔 칸은 양식에서도 비어 있습니다.`}
          </p>
          <FormEditor id={id} fields={fields} />
        </>
      )}
      {status !== "reading" && <FormActions id={id} failed={status === "failed"} message={message} />}
    </>
  );
}

export default function FormPage({ params }: PageProps<"/documents/forms/[id]">) {
  return (
    <main>
      <Suspense fallback={<p>양식을 불러오는 중...</p>}>
        <FormView params={params} />
      </Suspense>
      <p>
        <Link href="/documents/forms">양식 목록으로 가기</Link>
      </p>
    </main>
  );
}
