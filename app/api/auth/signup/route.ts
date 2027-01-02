import { logError } from "@/lib/log";
import { z } from "zod";
import { signUp } from "@/lib/accounts";
import { errorResponse } from "@/lib/http";
import { LOGIN_MESSAGES } from "@/lib/login-rules";

const Body = z.object({ agreed: z.literal(true) });

// POST /api/auth/signup: 약관에 동의하고 가입을 마친다.
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("약관에 모두 동의해 주세요.", 400);
  try {
    return (await signUp())
      ? new Response(null, { status: 201 })
      : errorResponse(LOGIN_MESSAGES.expired, 409);
  } catch (error) {
    logError("가입 실패", error);
    return errorResponse("가입하지 못했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }
}
