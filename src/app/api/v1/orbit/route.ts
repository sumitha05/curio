import { api } from "@/lib/mobile";
import { getOrbit } from "@/lib/people";

/** The brains you follow, and what is new in them. */
export async function GET(request: Request) {
  return api(request, async (userId) => Response.json(await getOrbit(userId)));
}
