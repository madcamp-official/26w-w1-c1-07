import { after } from "next/server";
import { getCurrentUserId } from "@/lib/current-user";
import { handle } from "@/lib/http";
import { refreshTraits } from "@/lib/traits";

// POST /api/traits: 아직 특성을 정하지 못한 활동을 다시 정한다.
export function POST() {
  return handle("특성 계산", async () => {
    const userId = await getCurrentUserId();
    after(() => refreshTraits(userId));
    return new Response(null, { status: 202 });
  });
}
