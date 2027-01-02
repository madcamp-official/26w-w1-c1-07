import { z } from "zod";
import { getCurrentUserId } from "@/lib/current-user";
import { deleteForm, saveForm } from "@/lib/forms/forms";
import { errorResponse, handle, invalidResponse, isId, noContent } from "@/lib/http";

type Context = RouteContext<"/api/forms/[id]">;
const notFound = () => errorResponse("양식을 찾을 수 없습니다.", 404);

const Body = z.object({
  fields: z
    .array(
      z.object({
        id: z.string().refine(isId),
        value: z
          .string()
          .max(5000, "한 칸에는 5,000자까지 쓸 수 있습니다.")
          .refine((value) => !value.includes("\0")),
      }),
    )
    .max(200),
});

// PATCH /api/forms/1: 고친 칸을 저장한다.
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidResponse(parsed.error.issues);
  return handle("저장", async () =>
    isId(id) && (await saveForm(await getCurrentUserId(), id, parsed.data.fields)) ? noContent() : notFound(),
  );
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  return handle("삭제", async () =>
    isId(id) && (await deleteForm(await getCurrentUserId(), id)) ? noContent() : notFound(),
  );
}
