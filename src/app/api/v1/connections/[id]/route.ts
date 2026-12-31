import { editConnection, removeConnection } from "@/lib/concepts";
import { api, fail, str } from "@/lib/mobile";

type Context = RouteContext<"/api/v1/connections/[id]">;

export async function PATCH(request: Request, { params }: Context) {
  return api(request, async (userId, body) => {
    const error = await editConnection(userId, (await params).id, {
      relationshipType: str(body, "relationshipType"),
      explanation: str(body, "explanation"),
    });
    return error ? fail(error, 400) : Response.json({ ok: true });
  });
}

export async function DELETE(request: Request, { params }: Context) {
  return api(request, async (userId) => {
    await removeConnection(userId, (await params).id);
    return Response.json({ ok: true });
  });
}
