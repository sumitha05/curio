import type { NextRequest } from "next/server";
import { api, fail } from "@/lib/mobile";
import { getRecap } from "@/lib/recap";

export async function GET(request: NextRequest, { params }: RouteContext<"/api/v1/recaps/[period]">) {
  const { period } = await params;
  return api(request, async (userId) => {
    const recap = await getRecap(userId, period, request.nextUrl.searchParams.get("zone") ?? "UTC");
    return recap ? Response.json(recap) : fail("not-found", 404);
  });
}
