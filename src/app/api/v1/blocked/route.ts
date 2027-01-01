import { api } from "@/lib/mobile";
import { listBlocked } from "@/lib/people";

export async function GET(request: Request) {
  return api(request, async (userId) => Response.json(await listBlocked(userId)));
}
