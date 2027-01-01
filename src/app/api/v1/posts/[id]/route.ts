import { api, fail } from "@/lib/mobile";
import { getPost, removePost } from "@/lib/people";

type Context = RouteContext<"/api/v1/posts/[id]">;

export async function GET(request: Request, { params }: Context) {
  return api(request, async (userId) => {
    const found = await getPost(userId, (await params).id);
    return found ? Response.json(found) : fail("not-found", 404);
  });
}

export async function DELETE(request: Request, { params }: Context) {
  return api(request, async (userId) => {
    await removePost(userId, (await params).id);
    return Response.json({ ok: true });
  });
}
