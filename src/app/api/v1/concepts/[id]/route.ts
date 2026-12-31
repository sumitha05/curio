import { editConcept, getConcept, removeConcept } from "@/lib/concepts";
import { api, fail, str } from "@/lib/mobile";

type Context = RouteContext<"/api/v1/concepts/[id]">;

export async function GET(request: Request, { params }: Context) {
  return api(request, async (userId) => {
    const found = await getConcept(userId, (await params).id);
    return found ? Response.json(found) : fail("not-found", 404);
  });
}

export async function PATCH(request: Request, { params }: Context) {
  return api(request, async (userId, body) => {
    const title = str(body, "title");
    if (!title) return fail("title", 400);
    const updated = await editConcept(userId, (await params).id, {
      title,
      shortDescription: str(body, "shortDescription"),
      detailedNotes: str(body, "detailedNotes"),
      status: str(body, "status"),
      isMaster: body.isMaster === true,
    });
    return updated ? Response.json({ ok: true }) : fail("not-found", 404);
  });
}

export async function DELETE(request: Request, { params }: Context) {
  return api(request, async (userId) => {
    await removeConcept(userId, (await params).id);
    return Response.json({ ok: true });
  });
}
