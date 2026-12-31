import { getRabbitHoles } from "@/lib/concepts";
import { api } from "@/lib/mobile";

export async function GET(request: Request) {
  return api(request, async (userId) => Response.json(await getRabbitHoles(userId)));
}
