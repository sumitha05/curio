import { getImage, imageResponse } from "@/lib/concepts";
import { getSharedImage } from "@/lib/people";
import { getUserId } from "@/lib/user";

/** A concept's picture, for the website: for its owner, and for anyone when the topic is shared. */
export async function GET(_request: Request, { params }: RouteContext<"/images/[id]">) {
  const { id } = await params;
  const userId = await getUserId();
  const own = userId ? await getImage(userId, id) : null;
  return own ? imageResponse(own) : imageResponse(await getSharedImage(userId, id), 3600);
}
