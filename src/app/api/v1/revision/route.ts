import { api } from "@/lib/mobile";
import { getRevision } from "@/lib/revision";

export async function GET(request: Request) {
  return api(request, async (userId) => Response.json(await getRevision(userId)));
}
