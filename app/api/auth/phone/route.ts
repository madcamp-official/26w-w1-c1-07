import { logError } from "@/lib/log";
import { z } from "zod";
import { completeLogin } from "@/lib/accounts";
import { forgetFirebaseUser, getVerifiedPhone } from "@/lib/firebase-token";
import { errorResponse } from "@/lib/http";

const Body = z.object({ idToken: z.string().min(1).max(5000) });

// POST /api/auth/phone: Firebase에서 번호를 확인한 뒤 받은 토큰으로 로그인한다.
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("인증 정보를 확인해 주세요.", 400);

  let phone: string;
  try {
    phone = await getVerifiedPhone(parsed.data.idToken);
  } catch (error) {
    console.error("전화번호 인증 확인 실패:", error instanceof Error ? error.name : "알 수 없는 오류");
    return errorResponse("인증하지 못했습니다. 인증번호를 다시 받아 주세요.", 401);
  }
  await forgetFirebaseUser(parsed.data.idToken);
  try {
    return Response.json({ next: await completeLogin("phone", phone) });
  } catch (error) {
    logError("전화번호 로그인 실패", error);
    return errorResponse("로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }
}
