import { api, fail, str } from "@/lib/mobile";
import { addComment } from "@/lib/people";

const STATUS = { "not-found": 404, "comment-empty": 400, "profile-needed": 403, "too-many": 429 };

export async function POST(request: Request, { params }: RouteContext<"/api/v1/posts/[id]/comments">) {
  return api(request, async (userId, body) => {
    const problem = await addComment(userId, (await params).id, str(body, "body"), true);
    return problem ? fail(problem, STATUS[problem]) : Response.json({ ok: true });
  });
}
