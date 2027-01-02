import { z } from "zod";
import { getCurrentUserId } from "@/lib/current-user";
import { createGroup } from "@/lib/forest";
import { errorResponse, handle, noContent, readBody, shortText } from "@/lib/http";
import { JOIN_ERRORS } from "@/lib/join-messages";

const Body = z.object({ name: shortText("그룹 이름을", 30) });

// POST /api/groups: 그룹을 만들고 첫 구성원이 된다.
export function POST(request: Request) {
  return handle("그룹 만들기", async () => {
    const { data, error } = await readBody(request, Body);
    if (error) return error;
    return (await createGroup(await getCurrentUserId(), data.name))
      ? noContent()
      : errorResponse(JOIN_ERRORS.full, 409);
  });
}
