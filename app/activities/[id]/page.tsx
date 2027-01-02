import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ActivityEditForm } from "@/app/components/activity-edit-form";
import { getActivity } from "@/lib/activities";
import { getCurrentUserId } from "@/lib/current-user";

async function EditActivity({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const activity = await getActivity(await getCurrentUserId(), id);
  if (!activity) notFound();
  return <ActivityEditForm activity={activity} />;
}

export default function ActivityPage({ params }: PageProps<"/activities/[id]">) {
  return (
    <main>
      <h1>활동 고치기</h1>
      <Suspense fallback={<p>활동을 불러오는 중...</p>}>
        <EditActivity params={params} />
      </Suspense>
    </main>
  );
}
