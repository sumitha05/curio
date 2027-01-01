import { api, fail } from "@/lib/mobile";
import { saveTopic } from "@/lib/people";

/** Puts someone's topic in your Rabbit Holes. */
export async function POST(request: Request, { params }: RouteContext<"/api/v1/shared/[id]/save">) {
  return api(request, async (userId) => {
    const saved = await saveTopic(userId, (await params).id);
    return saved ? Response.json(saved) : fail("not-found", 404);
  });
}
