import { addNote } from "@/lib/concepts";
import { api, fail, str } from "@/lib/mobile";

export async function POST(request: Request, { params }: RouteContext<"/api/v1/concepts/[id]/notes">) {
  return api(request, async (userId, body) => {
    const note = await addNote(userId, (await params).id, str(body, "html"));
    return note ? Response.json(note) : fail("not-found", 404);
  });
}
