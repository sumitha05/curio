import { api } from "@/lib/mobile";
import { listMyNotes } from "@/lib/people";

/** Your newest notes, to choose one for Synapse. */
export async function GET(request: Request) {
  return api(request, async (userId) => Response.json(await listMyNotes(userId)));
}
