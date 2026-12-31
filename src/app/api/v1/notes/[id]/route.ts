import { editNote, removeNote } from "@/lib/concepts";
import { api, fail, str } from "@/lib/mobile";

type Context = RouteContext<"/api/v1/notes/[id]">;

export async function PATCH(request: Request, { params }: Context) {
  return api(request, async (userId, body) => ((await editNote(userId, (await params).id, str(body, "html"))) ? Response.json({ ok: true }) : fail("not-found", 404)));
}

export async function DELETE(request: Request, { params }: Context) {
  return api(request, async (userId) => {
    await removeNote(userId, (await params).id);
    return Response.json({ ok: true });
  });
}
