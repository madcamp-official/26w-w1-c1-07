import { getCurrentUserId } from "@/lib/current-user";
import { settleDraft } from "@/lib/documents";
import { errorResponse, handle, isId, noContent } from "@/lib/http";

type Context = RouteContext<"/api/document-items/[id]/draft">;

function settle(params: Context["params"], apply: boolean) {
  return handle("저장", async () => {
    const { id } = await params;
    return isId(id) && (await settleDraft(await getCurrentUserId(), id, apply))
      ? noContent()
      : errorResponse("이미 처리한 내용입니다. 화면을 새로고침해 주세요.", 409);
  });
}

// POST: 새로 쓴 글을 반영한다. DELETE: 지금 글을 그대로 둔다.
export const POST = (_request: Request, { params }: Context) => settle(params, true);
export const DELETE = (_request: Request, { params }: Context) => settle(params, false);
