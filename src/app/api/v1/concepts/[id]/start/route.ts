import { startExploring } from "@/lib/concepts";
import { api, fail } from "@/lib/mobile";

/** Starts exploring a Rabbit Hole. */
export async function POST(request: Request, { params }: RouteContext<"/api/v1/concepts/[id]/start">) {
  return api(request, async (userId) => {
    const topic = await startExploring(userId, (await params).id);
    return topic ? Response.json(topic) : fail("not-found", 404);
  });
}
