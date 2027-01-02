import { z } from "zod";
import { getCurrentUserId } from "@/lib/current-user";
import { errorResponse, handle, isId, noContent, readBody } from "@/lib/http";
import { deletePlan, setPlanDone } from "@/lib/plans";

type Context = RouteContext<"/api/plans/[id]">;
const notFound = () => errorResponse("계획을 찾을 수 없습니다.", 404);

// PATCH /api/plans/4: 이룬 목표인지 표시한다.
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  return handle("저장", async () => {
    const { data, error } = await readBody(request, z.object({ done: z.boolean() }));
    if (error) return error;
    return isId(id) && (await setPlanDone(await getCurrentUserId(), id, data.done)) ? noContent() : notFound();
  });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  return handle("삭제", async () =>
    isId(id) && (await deletePlan(await getCurrentUserId(), id)) ? noContent() : notFound(),
  );
}
