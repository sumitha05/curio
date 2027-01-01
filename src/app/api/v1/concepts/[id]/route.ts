import { editConcept, getConcept, removeConcept } from "@/lib/concepts";
import { api, fail, list, str } from "@/lib/mobile";

type Context = RouteContext<"/api/v1/concepts/[id]">;

export async function GET(request: Request, { params }: Context) {
  return api(request, async (userId) => {
    const found = await getConcept(userId, (await params).id);
    return found ? Response.json(found) : fail("not-found", 404);
  });
}

export async function PATCH(request: Request, { params }: Context) {
  return api(request, async (userId, body) => {
    // Only what is sent changes.
    const text = (key: string) => (key in body ? str(body, key) : undefined);
    const title = text("title");
    if (title === "") return fail("title", 400);
    const updated = await editConcept(userId, (await params).id, {
      title,
      shortDescription: text("shortDescription"),
      detailedNotes: text("detailedNotes"),
      status: text("status"),
      tags: list(body, "tags"),
      isMaster: "isMaster" in body ? body.isMaster === true : undefined,
      isPrivate: "isPrivate" in body ? body.isPrivate === true : undefined,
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
