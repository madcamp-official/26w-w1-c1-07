import { z } from "zod";
import { logInWithPassword } from "@/lib/accounts";
import { errorResponse, handle, noContent, readBody } from "@/lib/http";
import { LOCK_MINUTES, MAX_PASSWORD, toLoginId } from "@/lib/login-rules";

const Body = z.object({ id: z.string().max(100), password: z.string().min(1).max(MAX_PASSWORD) });
const WRONG = "아이디나 비밀번호가 맞지 않습니다.";

// POST /api/auth/password: 아이디와 비밀번호로 로그인한다.
export async function POST(request: Request) {
  const { data } = await readBody(request, Body);
  const id = data && toLoginId(data.id);
  if (!id) return errorResponse(WRONG, 401);
  return handle("로그인", async () => {
    const result = await logInWithPassword(id, data.password);
    if (result === "locked") {
      return errorResponse(`비밀번호를 여러 번 틀렸습니다. ${LOCK_MINUTES}분 뒤에 다시 시도해 주세요.`, 429);
    }
    return result === "ok" ? noContent() : errorResponse(WRONG, 401);
  });
}
