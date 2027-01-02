import { ApplicationBody } from "@/lib/application-input";
import { getCurrentUserId } from "@/lib/current-user";
import { errorResponse, handle, isId, noContent, readBody } from "@/lib/http";
import { deleteApplication, updateApplication } from "@/lib/plans";

type Context = RouteContext<"/api/applications/[id]">;
const notFound = () => errorResponse("지원 내역을 찾을 수 없습니다.", 404);

// PUT /api/applications/5: 지원 여부와 결과를 고친다.
export async function PUT(request: Request, { params }: Context) {
  const { id } = await params;
  return handle("저장", async () => {
    const { data, error } = await readBody(request, ApplicationBody);
    if (error) return error;
    return isId(id) && (await updateApplication(await getCurrentUserId(), id, data))
      ? noContent()
      : notFound();
  });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  return handle("삭제", async () =>
    isId(id) && (await deleteApplication(await getCurrentUserId(), id)) ? noContent() : notFound(),
  );
}
