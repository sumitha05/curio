import { api, fail } from "@/lib/mobile";
import { setFollowing } from "@/lib/people";

type Context = RouteContext<"/api/v1/people/[handle]/follow">;

const change = (request: Request, { params }: Context, following: boolean) => api(request, async (userId) => ((await setFollowing(userId, (await params).handle, following)) ? Response.json({ ok: true }) : fail("not-found", 404)));

export const POST = (request: Request, context: Context) => change(request, context, true);
export const DELETE = (request: Request, context: Context) => change(request, context, false);
