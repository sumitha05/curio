import { api, fail } from "@/lib/mobile";
import { tryPro } from "@/lib/pro";

/** Turns Pro on or off for people who may try it before it can be bought. */
export async function POST(request: Request) {
  return api(request, async (userId, body) => ((await tryPro(userId, body.on === true)) ? Response.json({ ok: true }) : fail("pro-closed", 403)));
}
