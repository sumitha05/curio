import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { getLibrary } from "@/lib/concepts";
import { api } from "@/lib/mobile";

/** Everything the app keeps on the phone to open without internet. `have` is the version it has, which isn't sent again. */
export async function GET(request: NextRequest) {
  return api(request, async (userId) => {
    const library = await getLibrary(userId);
    const version = createHash("sha256").update(JSON.stringify(library)).digest("base64url").slice(0, 22);
    return Response.json(request.nextUrl.searchParams.get("have") === version ? { version } : { version, ...library });
  });
}
