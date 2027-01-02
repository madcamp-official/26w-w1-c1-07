import { ApplicationBody } from "@/lib/application-input";
import { getCurrentUserId } from "@/lib/current-user";
import { handle, noContent, readBody } from "@/lib/http";
import { addApplication } from "@/lib/plans";

// POST /api/applications: 지원하려는 활동을 등록한다.
export function POST(request: Request) {
  return handle("저장", async () => {
    const { data, error } = await readBody(request, ApplicationBody);
    if (error) return error;
    await addApplication(await getCurrentUserId(), data);
    return noContent();
  });
}
