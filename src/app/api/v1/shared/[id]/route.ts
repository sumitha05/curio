import { api, fail } from "@/lib/mobile";
import { getSharedTopic } from "@/lib/people";

/** A topic in someone's brain, as others see it. */
export async function GET(request: Request, { params }: RouteContext<"/api/v1/shared/[id]">) {
  return api(request, async (userId) => {
    const found = await getSharedTopic(userId, (await params).id);
    return found ? Response.json(found) : fail("not-found", 404);
  });
}
