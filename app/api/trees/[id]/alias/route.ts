import { z } from "zod";
import { getCurrentUserId } from "@/lib/current-user";
import { setAlias } from "@/lib/forest";
import { errorResponse, handle, isId, noContent, readBody } from "@/lib/http";

const Body = z.object({
  alias: z
    .string()
    .trim()
    .max(20, "별칭은 20자까지 쓸 수 있습니다.")
    .refine((text) => !text.includes("\0")),
});

// PUT /api/trees/3/alias: 나에게만 보이는 별칭을 붙인다. 비우면 지운다.
export async function PUT(request: Request, { params }: RouteContext<"/api/trees/[id]/alias">) {
  const { id } = await params;
  return handle("별칭 저장", async () => {
    const { data, error } = await readBody(request, Body);
    if (error) return error;
    return isId(id) && (await setAlias(await getCurrentUserId(), id, data.alias))
      ? noContent()
      : errorResponse("나무를 찾을 수 없습니다.", 404);
  });
}
