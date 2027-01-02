import { logError } from "@/lib/log";
import { startAnalysis } from "@/lib/analysis";
import { checkSpending } from "@/lib/ai/budget";
import { LimitError, withGuestTurns } from "@/lib/ai/limit";
import { getCurrentUserId } from "@/lib/current-user";
import { createDiary } from "@/lib/diaries";
import { checkDiary } from "@/lib/diary-rules";
import { errorResponse } from "@/lib/http";

// POST /api/diaries: 일기 한 편을 저장한다.
export async function POST(request: Request) {
  // 1. 보낸 내용을 읽고 검사한다. JSON이 아니면 오류가 나므로 null로 바꾼다.
  const checked = checkDiary(await request.json().catch(() => null));
  if (!checked.ok) {
    return Response.json({ error: checked.error }, { status: 400 });
  }

  // 2. 저장하고 결과를 돌려준다.
  try {
    const userId = await getCurrentUserId();
    const diary = await withGuestTurns(userId, "diary", 1, () =>
      createDiary(userId, checked.content),
    );
    // 분석을 시작하지 못해도 일기는 이미 저장됐으므로 성공으로 답한다.
    await checkSpending(userId)
      .then(() => startAnalysis(userId, diary.id))
      .catch((error) => logError("분석 시작 실패", error));
    return Response.json({ diary }, { status: 201 });
  } catch (error) {
    if (error instanceof LimitError) return errorResponse(error.message, 429);
    // 자세한 오류는 서버에만 남기고, 사용자에게는 짧게 알린다.
    logError("일기 저장 실패", error);
    return Response.json(
      { error: "일기를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 500 },
    );
  }
}
