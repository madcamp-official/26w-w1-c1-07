import { z } from "zod";
import { getCurrentUserId } from "@/lib/current-user";
import { sendCheer } from "@/lib/forest";
import { errorResponse, handle, isId, noContent, readBody } from "@/lib/http";

const Body = z.object({ kind: z.enum(["water", "fertilizer"]) });

// POST /api/trees/3/cheers: 물이나 비료를 주며 응원한다.
export async function POST(request: Request, { params }: RouteContext<"/api/trees/[id]/cheers">) {
  const { id } = await params;
  return handle("응원", async () => {
    const { data, error } = await readBody(request, Body);
    if (error) return error;
    const result = isId(id) ? await sendCheer(await getCurrentUserId(), id, data.kind) : "not_found";
    if (result === "ok") return noContent();
    return result === "already"
      ? errorResponse("오늘은 이미 응원했습니다. 내일 다시 할 수 있어요.", 409)
      : errorResponse("나무를 찾을 수 없습니다.", 404);
  });
}
