import { api, fail, str } from "@/lib/mobile";
import { report } from "@/lib/people";

export async function POST(request: Request) {
  return api(request, async (userId, body) => ((await report(userId, str(body, "kind"), str(body, "target"), str(body, "reason"))) ? Response.json({ ok: true }) : fail("not-found", 404)));
}
