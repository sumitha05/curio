import { chooseCover } from "@/lib/concepts";
import { api, fail, str } from "@/lib/mobile";

/** Chooses the picture at the top of a topic. */
export async function POST(request: Request, { params }: RouteContext<"/api/v1/concepts/[id]/cover">) {
  return api(request, async (userId, body) => ((await chooseCover(userId, (await params).id, str(body, "cover"))) ? Response.json({ ok: true }) : fail("not-found", 404)));
}
