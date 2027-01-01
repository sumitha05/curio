import type { NextRequest } from "next/server";
import { api } from "@/lib/mobile";
import { listRecaps } from "@/lib/recap";

/** The months and years someone can look back on. `zone` is the phone's time zone. */
export async function GET(request: NextRequest) {
  return api(request, async (userId) => Response.json(await listRecaps(userId, request.nextUrl.searchParams.get("zone") ?? "UTC")));
}
