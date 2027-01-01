import { api, fail } from "@/lib/mobile";
import { getInsights, hasPro } from "@/lib/pro";

export async function GET(request: Request) {
  return api(request, async (userId) => ((await hasPro(userId)) ? Response.json(await getInsights(userId)) : fail("pro-needed", 402)));
}
