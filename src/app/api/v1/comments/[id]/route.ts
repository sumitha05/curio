import { api } from "@/lib/mobile";
import { removeComment } from "@/lib/people";

export async function DELETE(request: Request, { params }: RouteContext<"/api/v1/comments/[id]">) {
  return api(request, async (userId) => {
    await removeComment(userId, (await params).id);
    return Response.json({ ok: true });
  });
}
