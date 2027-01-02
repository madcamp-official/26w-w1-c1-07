import { getPool } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { startSession } from "@/lib/sessions";

// POST /api/auth/dev: 시험용 사용자로 로그인한다. npm run dev로 실행할 때만 작동한다.
export async function POST() {
  if (process.env.NODE_ENV !== "development") return errorResponse("없는 주소입니다.", 404);
  const user = await getPool().query<{ id: string }>("SELECT id FROM users ORDER BY id LIMIT 1");
  if (!user.rows[0]) return errorResponse("npm run db:setup을 먼저 실행해 주세요.", 404);
  await startSession(user.rows[0].id);
  return new Response(null, { status: 204 });
}
