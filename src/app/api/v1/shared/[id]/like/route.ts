import { api, fail } from "@/lib/mobile";
import { setLiked } from "@/lib/people";

type Context = RouteContext<"/api/v1/shared/[id]/like">;

const change = (request: Request, { params }: Context, liked: boolean) => api(request, async (userId) => ((await setLiked(userId, (await params).id, liked)) ? Response.json({ ok: true }) : fail("not-found", 404)));

export const POST = (request: Request, context: Context) => change(request, context, true);
export const DELETE = (request: Request, context: Context) => change(request, context, false);
