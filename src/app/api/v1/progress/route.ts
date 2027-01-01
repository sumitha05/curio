import type { NextRequest } from "next/server";
import { api } from "@/lib/mobile";
import { getProgress } from "@/lib/progress";

/** Totals, growth and streak for the Profile page. `zone` is the phone's time zone, such as Asia/Kolkata. */
export async function GET(request: NextRequest) {
  return api(request, async (userId) => Response.json(await getProgress(userId, request.nextUrl.searchParams.get("zone") ?? "UTC")));
}
