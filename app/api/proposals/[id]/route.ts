import { logError } from "@/lib/log";
import { after } from "next/server";
import { collectProposal, dismissProposal } from "@/lib/activities";
import { getCurrentUserId } from "@/lib/current-user";
import { errorResponse, isId } from "@/lib/http";
import { refreshTraits } from "@/lib/traits";

type Context = RouteContext<"/api/proposals/[id]">;
const NOT_FOUND = "이미 처리했거나 없는 제안입니다. 화면을 새로고침해 주세요.";

// POST /api/proposals/3: 3번 제안을 승인해 활동이나 이야기 소재로 저장한다.
export async function POST(request: Request, { params }: Context) {
  const { id } = await params;
  if (!isId(id)) return errorResponse(NOT_FOUND, 404);
  try {
    const body: unknown = await request.json().catch(() => null);
    const userId = await getCurrentUserId();
    const result = await collectProposal(userId, id, body);
    if (result === "not_found") return errorResponse(NOT_FOUND, 404);
    if (result === "invalid") {
      return errorResponse("활동 이름과 기간을 확인해 주세요. 기간은 2026-10-05처럼 씁니다.", 400);
    }
    after(() => refreshTraits(userId));
    return new Response(null, { status: 201 });
  } catch (error) {
    logError("수집 실패", error);
    return errorResponse("수집하지 못했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }
}

// DELETE /api/proposals/3: 3번 제안을 수집하지 않고 넘긴다.
export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!isId(id)) return errorResponse(NOT_FOUND, 404);
  try {
    const dismissed = await dismissProposal(await getCurrentUserId(), id);
    return dismissed ? new Response(null, { status: 204 }) : errorResponse(NOT_FOUND, 404);
  } catch (error) {
    logError("제안 넘기기 실패", error);
    return errorResponse("처리하지 못했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }
}
