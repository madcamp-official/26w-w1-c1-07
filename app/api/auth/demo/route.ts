import { z } from "zod";
import { startAsDemo } from "@/lib/accounts";
import { errorResponse, handle } from "@/lib/http";

const Body = z.object({ agreed: z.literal(true) });

// POST /api/auth/demo: 약관에 동의하고, 기록이 채워진 예시 계정으로 시작한다.
// 파일에 넣을 예시 이름은 서버에 저장하지 않으므로 브라우저로 보낸다.
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("약관에 모두 동의해 주세요.", 400);
  return handle("예시 계정 시작", async () => Response.json({ contact: await startAsDemo() }, { status: 201 }));
}
