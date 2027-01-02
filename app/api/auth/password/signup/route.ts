import { z } from "zod";
import { registerPassword } from "@/lib/accounts";
import { errorResponse, handle, readBody } from "@/lib/http";
import { ID_RULE, MAX_PASSWORD, MIN_PASSWORD, PASSWORD_RULE, toLoginId } from "@/lib/login-rules";

const Body = z.object({
  id: z.string().max(100, ID_RULE),
  password: z.string().min(MIN_PASSWORD, PASSWORD_RULE).max(MAX_PASSWORD, PASSWORD_RULE),
});

// POST /api/auth/password/signup: 쓸 아이디와 비밀번호를 정한다. 계정은 약관에 동의하면 생긴다.
// 이미 로그인한 게스트면 지금 계정에 연결한다.
export async function POST(request: Request) {
  const { data, error } = await readBody(request, Body);
  if (error) return error;
  const id = toLoginId(data.id);
  if (!id) return errorResponse(ID_RULE, 400);
  return handle("회원가입", async () => {
    const next = await registerPassword(id, data.password);
    return next ? Response.json({ next }) : errorResponse("이미 쓰고 있는 아이디입니다.", 409);
  });
}
