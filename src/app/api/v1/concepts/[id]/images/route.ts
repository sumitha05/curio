import { addImage } from "@/lib/concepts";
import { api, fail, str } from "@/lib/mobile";

export async function POST(request: Request, { params }: RouteContext<"/api/v1/concepts/[id]/images">) {
  return api(request, async (userId, body) => {
    const result = await addImage(userId, (await params).id, str(body, "base64"), str(body, "noteId"), body.cover === true, str(body, "id"));
    return "error" in result ? fail(result.error, result.error === "not-found" ? 404 : 400) : Response.json(result);
  });
}
