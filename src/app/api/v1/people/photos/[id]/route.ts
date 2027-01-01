import { imageResponse } from "@/lib/concepts";
import { api } from "@/lib/mobile";
import { getProfilePhoto } from "@/lib/people";

export async function GET(request: Request, { params }: RouteContext<"/api/v1/people/photos/[id]">) {
  return api(request, async (userId) => imageResponse(await getProfilePhoto(userId, (await params).id), 86400));
}
