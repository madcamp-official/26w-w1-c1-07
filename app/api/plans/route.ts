import { z } from "zod";
import { getCurrentUserId } from "@/lib/current-user";
import { handle, noContent, readBody, shortText } from "@/lib/http";
import { addPlan } from "@/lib/plans";
import { isDate } from "@/lib/time-rules";

const Body = z.object({
  kind: z.enum(["event", "goal"]),
  title: shortText("제목을", 100),
  date: z.string().refine(isDate, "날짜를 골라 주세요."),
});

// POST /api/plans: 달력에 예정일이나 목표를 적는다.
export function POST(request: Request) {
  return handle("저장", async () => {
    const { data, error } = await readBody(request, Body);
    if (error) return error;
    await addPlan(await getCurrentUserId(), data.kind, data.title, data.date);
    return noContent();
  });
}
