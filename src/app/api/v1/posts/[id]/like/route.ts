import { api, fail } from "@/lib/mobile";
import { setPostLiked } from "@/lib/people";

type Context = RouteContext<"/api/v1/posts/[id]/like">;

const change = (request: Request, { params }: Context, liked: boolean) => api(request, async (userId) => ((await setPostLiked(userId, (await params).id, liked)) ? Response.json({ ok: true }) : fail("not-found", 404)));

export const POST = (request: Request, context: Context) => change(request, context, true);
export const DELETE = (request: Request, context: Context) => change(request, context, false);
