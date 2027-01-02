import { z } from "zod";
import { startAsGuest } from "@/lib/accounts";
import { errorResponse, handle } from "@/lib/http";

const Body = z.object({ agreed: z.literal(true) });

// POST /api/auth/guest: 약관에 동의하고 로그인 정보 없이 시작한다.
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("약관에 모두 동의해 주세요.", 400);
  return handle("게스트 시작", async () => {
    await startAsGuest();
    return new Response(null, { status: 201 });
  });
}
