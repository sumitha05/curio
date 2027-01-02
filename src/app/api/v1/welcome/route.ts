import { api, fail, list, str } from "@/lib/mobile";
import { beginBrain } from "@/lib/welcome";

/** Keeps what someone entered in the welcome. */
export async function POST(request: Request) {
  return api(request, async (userId, body) => {
    const problem = await beginBrain(userId, { name: str(body, "name"), handle: str(body, "handle"), topics: list(body, "topics") ?? [] });
    return problem ? fail(problem, 400) : Response.json({ ok: true });
  });
}
