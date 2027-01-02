import { ActivityEditForm } from "@/app/components/activity-edit-form";

export default function NewActivityPage() {
  return (
    <main>
      <h1>활동 직접 추가</h1>
      <p>이름만 쓰고 저장해도 됩니다. 나머지는 나중에 채울 수 있습니다.</p>
      <ActivityEditForm activity={null} />
    </main>
  );
}
