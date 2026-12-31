import { connect } from "@/lib/concepts";
import { api, fail, str } from "@/lib/mobile";

export async function POST(request: Request, { params }: RouteContext<"/api/v1/concepts/[id]/connections">) {
  return api(request, async (userId, body) => {
    const error = await connect(userId, (await params).id, {
      targetId: str(body, "targetId"),
      relationshipType: str(body, "relationshipType"),
      explanation: str(body, "explanation"),
    });
    return error ? fail(error, 400) : Response.json({ ok: true });
  });
}
