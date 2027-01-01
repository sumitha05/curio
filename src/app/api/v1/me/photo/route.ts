import { api, fail, str } from "@/lib/mobile";
import { getMe, setProfilePhoto } from "@/lib/people";

/** Uses a photo as your picture. Choosing dots again, with PATCH on /me, deletes it. */
export async function POST(request: Request) {
  return api(request, async (userId, body) => ((await setProfilePhoto(userId, str(body, "base64"))) ? Response.json(await getMe(userId)) : fail("image-invalid", 400)));
}
