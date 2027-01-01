import type { NextRequest } from "next/server";
import { api } from "@/lib/mobile";
import { getFeed } from "@/lib/people";

/** Synapse, a part at a time. `from` is "orbit", or `by` is someone's username. */
export async function GET(request: NextRequest) {
  return api(request, async (userId) => {
    const query = request.nextUrl.searchParams;
    return Response.json(await getFeed(userId, { orbit: query.get("from") === "orbit", handle: query.get("by") ?? undefined }, query.get("after")));
  });
}
