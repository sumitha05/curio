import { api } from "@/lib/mobile";
import { getActivity, sawActivity } from "@/lib/people";

/** What others did with your topics. */
export async function GET(request: Request) {
  return api(request, async (userId) => Response.json(await getActivity(userId)));
}

/** Marks all of it as seen. */
export async function POST(request: Request) {
  return api(request, async (userId) => {
    await sawActivity(userId);
    return Response.json({ ok: true });
  });
}
