import { z } from "zod";
import { getCurrentUserId } from "@/lib/current-user";
import { MAX_TREES } from "@/lib/forest-rules";
import { errorResponse, handle, noContent, readBody } from "@/lib/http";
import { getActivityCount, saveSettings } from "@/lib/tree";
import { DECORATIONS } from "@/lib/tree-rules";

const Body = z.object({
  shapePrivate: z.boolean().optional(),
  treeCount: z.number().int().min(1).max(MAX_TREES).optional(),
  decorations: z.array(z.enum(DECORATIONS.map(({ id }) => id))).max(DECORATIONS.length).optional(),
});

// PATCH /api/settings: 보낸 설정만 바꾼다.
export function PATCH(request: Request) {
  return handle("설정 저장", async () => {
    const { data, error } = await readBody(request, Body);
    if (error) return error;
    const userId = await getCurrentUserId();
    if (data.decorations?.length) {
      // 아직 열리지 않은 장식은 화면에서 막더라도 서버에서 한 번 더 확인한다.
      const count = await getActivityCount(userId);
      if (DECORATIONS.some(({ id, activities }) => data.decorations?.includes(id) && activities > count)) {
        return errorResponse("활동을 더 모으면 쓸 수 있는 장식입니다.", 409);
      }
    }
    await saveSettings(userId, data);
    return noContent();
  });
}
