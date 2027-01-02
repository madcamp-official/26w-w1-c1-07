import { logError } from "@/lib/log";
import { startAnalysis } from "@/lib/analysis";
import { withGuestTurns } from "@/lib/ai/limit";
import { getCurrentUserId } from "@/lib/current-user";
import { deleteDiary, updateDiary } from "@/lib/diaries";
import { checkDiary } from "@/lib/diary-rules";
import { isId } from "@/lib/http";

type Context = RouteContext<"/api/diaries/[id]">;

// 없는 일기와 다른 사람의 일기에 같은 답을 한다.
// 다르게 답하면 그 번호의 일기가 있다는 사실이 드러난다.
function notFound() {
  return Response.json({ error: "일기를 찾을 수 없습니다." }, { status: 404 });
}

// PATCH /api/diaries/5: 5번 일기의 내용을 고친다.
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  if (!isId(id)) return notFound();

  const checked = checkDiary(await request.json().catch(() => null));
  if (!checked.ok) {
    return Response.json({ error: checked.error }, { status: 400 });
  }

  try {
    const userId = await getCurrentUserId();
    const diary = await updateDiary(userId, id, checked.content);
    if (!diary) return notFound();
    // 사실이 달라졌는지 다시 본다. 시작하지 못해도 고친 일기는 저장되어 있다.
    await withGuestTurns(userId, "other", 1, () => startAnalysis(userId, id)).catch((error) => logError("분석 시작 실패", error));
    return Response.json({ diary });
  } catch (error) {
    logError("일기 수정 실패", error);
    return Response.json(
      { error: "일기를 수정하지 못했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 500 },
    );
  }
}

// DELETE /api/diaries/5: 5번 일기를 지운다.
export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!isId(id)) return notFound();

  try {
    const deleted = await deleteDiary(await getCurrentUserId(), id);
    // 204: 성공했고 돌려줄 내용은 없음
    return deleted ? new Response(null, { status: 204 }) : notFound();
  } catch (error) {
    logError("일기 삭제 실패", error);
    return Response.json(
      { error: "일기를 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 500 },
    );
  }
}
