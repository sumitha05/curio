import { getImage, imageResponse, removeImage } from "@/lib/concepts";
import { api } from "@/lib/mobile";

type Context = RouteContext<"/api/v1/images/[id]">;

export async function GET(request: Request, { params }: Context) {
  return api(request, async (userId) => imageResponse(await getImage(userId, (await params).id)));
}

export async function DELETE(request: Request, { params }: Context) {
  return api(request, async (userId) => {
    await removeImage(userId, (await params).id);
    return Response.json({ ok: true });
  });
}
