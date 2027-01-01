import { getImage, imageResponse, removeImage } from "@/lib/concepts";
import { api } from "@/lib/mobile";
import { getSharedImage } from "@/lib/people";

type Context = RouteContext<"/api/v1/images/[id]">;

export async function GET(request: Request, { params }: Context) {
  return api(request, async (userId) => {
    const { id } = await params;
    const own = await getImage(userId, id);
    return own ? imageResponse(own) : imageResponse(await getSharedImage(userId, id), 3600);
  });
}

export async function DELETE(request: Request, { params }: Context) {
  return api(request, async (userId) => {
    await removeImage(userId, (await params).id);
    return Response.json({ ok: true });
  });
}
