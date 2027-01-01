import { imageResponse } from "@/lib/concepts";
import { getProfilePhoto } from "@/lib/people";
import { getUserId } from "@/lib/user";

/** Someone's picture, for the website. Visitors only get those of people who share their brain. */
export async function GET(_request: Request, { params }: RouteContext<"/images/people/[id]">) {
  return imageResponse(await getProfilePhoto(await getUserId(), (await params).id), 86400);
}
