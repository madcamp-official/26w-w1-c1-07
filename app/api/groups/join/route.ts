import { CodeBody } from "@/lib/code-input";
import { getCurrentUserId } from "@/lib/current-user";
import { joinGroup } from "@/lib/forest";
import { errorResponse, handle, noContent, readBody } from "@/lib/http";
import { JOIN_ERRORS } from "@/lib/join-messages";

// POST /api/groups/join: 그룹 코드로 그룹에 들어간다.
export function POST(request: Request) {
  return handle("그룹 참여", async () => {
    const { data, error } = await readBody(request, CodeBody);
    if (error) return error;
    const result = await joinGroup(await getCurrentUserId(), data.code);
    return result === "ok"
      ? noContent()
      : errorResponse(JOIN_ERRORS[result], result === "not_found" ? 404 : 409);
  });
}
