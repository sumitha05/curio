import { api, fail } from "@/lib/mobile";
import { recordRevision } from "@/lib/revision";

export async function POST(request: Request, { params }: RouteContext<"/api/v1/concepts/[id]/revision">) {
  return api(request, async (userId, body) => {
    const done = await recordRevision(userId, (await params).id, body.remembered === true);
    return done ? Response.json(done) : fail("not-found", 404);
  });
}
