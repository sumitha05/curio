import type { NextRequest } from "next/server";
import { apiUserId } from "@/lib/mobile";
import { checkHandle } from "@/lib/people";

/** Whether someone can have a username. `problem` is null when they can. It is also asked before signing in, while starting a brain. */
export async function GET(request: NextRequest) {
  const problem = await checkHandle(await apiUserId(request), request.nextUrl.searchParams.get("name") ?? "");
  return Response.json({ problem }, { headers: { "Cache-Control": "private, no-store" } });
}
