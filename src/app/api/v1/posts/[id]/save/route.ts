import { api, fail } from "@/lib/mobile";
import { savePost } from "@/lib/people";

/** Puts the topic of a post in your Rabbit Holes. */
export async function POST(request: Request, { params }: RouteContext<"/api/v1/posts/[id]/save">) {
  return api(request, async (userId) => {
    const saved = await savePost(userId, (await params).id);
    return saved ? Response.json(saved) : fail("not-found", 404);
  });
}
