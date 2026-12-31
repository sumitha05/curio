import { getImage, imageResponse } from "@/lib/concepts";
import { getUserId } from "@/lib/user";

/** A concept's picture, for the website. Only its owner can open it. */
export async function GET(_request: Request, { params }: RouteContext<"/images/[id]">) {
  const userId = await getUserId();
  return imageResponse(userId ? await getImage(userId, (await params).id) : null);
}
