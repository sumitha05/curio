import type { NextRequest } from "next/server";
import { api } from "@/lib/mobile";
import { listPeople } from "@/lib/people";

export async function GET(request: NextRequest) {
  return api(request, async (userId) => Response.json(await listPeople(userId, request.nextUrl.searchParams.get("q") ?? "")));
}
