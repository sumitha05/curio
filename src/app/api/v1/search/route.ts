import type { NextRequest } from "next/server";
import { searchTitles } from "@/lib/concepts";
import { api } from "@/lib/mobile";

export async function GET(request: NextRequest) {
  return api(request, async (userId) => Response.json(await searchTitles(userId, request.nextUrl.searchParams.get("q") ?? "", request.nextUrl.searchParams.has("tags"))));
}
