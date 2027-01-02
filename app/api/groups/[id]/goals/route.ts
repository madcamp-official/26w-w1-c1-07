import { z } from "zod";
import { getCurrentUserId } from "@/lib/current-user";
import { addGroupGoal } from "@/lib/forest";
import { errorResponse, handle, isId, noContent, readBody, shortText } from "@/lib/http";
import { isDate } from "@/lib/time-rules";

const Body = z.object({
  title: shortText("목표를", 60),
  date: z.string().refine(isDate, "날짜를 확인해 주세요.").nullable(),
});

// POST /api/groups/2/goals: 그룹의 공동 목표를 세운다.
export async function POST(request: Request, { params }: RouteContext<"/api/groups/[id]/goals">) {
  const { id } = await params;
  return handle("목표 저장", async () => {
    const { data, error } = await readBody(request, Body);
    if (error) return error;
    const result = isId(id)
      ? await addGroupGoal(await getCurrentUserId(), id, data.title, data.date)
      : "not_found";
    if (result === "ok") return noContent();
    return result === "full"
      ? errorResponse("공동 목표는 10개까지 세울 수 있습니다.", 409)
      : errorResponse("그룹을 찾을 수 없습니다.", 404);
  });
}
