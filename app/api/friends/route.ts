import { CodeBody } from "@/lib/code-input";
import { getCurrentUserId } from "@/lib/current-user";
import { addFriend } from "@/lib/forest";
import { errorResponse, handle, noContent, readBody } from "@/lib/http";
import { JOIN_ERRORS } from "@/lib/join-messages";

// POST /api/friends: 친구 코드로 내 둘러보기에 나무를 추가한다.
export function POST(request: Request) {
  return handle("친구 추가", async () => {
    const { data, error } = await readBody(request, CodeBody);
    if (error) return error;
    const result = await addFriend(await getCurrentUserId(), data.code);
    return result === "ok"
      ? noContent()
      : errorResponse(JOIN_ERRORS[result], result === "not_found" ? 404 : 409);
  });
}
