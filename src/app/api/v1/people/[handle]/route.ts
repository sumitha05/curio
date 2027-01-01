import { placed } from "@/lib/graph";
import { api, fail } from "@/lib/mobile";
import { getPerson } from "@/lib/people";

/** Someone's profile, with their brain laid out like your own. */
export async function GET(request: Request, { params }: RouteContext<"/api/v1/people/[handle]">) {
  return api(request, async (userId) => {
    const found = await getPerson(userId, (await params).handle);
    if (!found) return fail("not-found", 404);
    const { graph, brainColor, ...rest } = found;
    return Response.json({ ...rest, graph: placed(graph, brainColor) });
  });
}
