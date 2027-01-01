import { api, fail } from "@/lib/mobile";
import { setBlocked } from "@/lib/people";

type Context = RouteContext<"/api/v1/people/[handle]/block">;

const change = (request: Request, { params }: Context, blocked: boolean) => api(request, async (userId) => ((await setBlocked(userId, (await params).handle, blocked)) ? Response.json({ ok: true }) : fail("not-found", 404)));

export const POST = (request: Request, context: Context) => change(request, context, true);
export const DELETE = (request: Request, context: Context) => change(request, context, false);
