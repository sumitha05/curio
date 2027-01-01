import { api, fail, str } from "@/lib/mobile";
import { deleteMe, editMe, getMe } from "@/lib/people";

export async function GET(request: Request) {
  return api(request, async (userId) => Response.json(await getMe(userId)));
}

export async function PATCH(request: Request) {
  return api(request, async (userId, body) => {
    const text = (key: string) => (key in body ? str(body, key) : undefined);
    const problem = await editMe(userId, { name: text("name"), handle: text("handle"), bio: text("bio"), avatar: text("avatar"), brainColor: text("brainColor"), isPublic: "isPublic" in body ? body.isPublic === true : undefined });
    return problem ? fail(problem, problem === "pro-needed" ? 402 : 400) : Response.json(await getMe(userId));
  });
}

/** Deletes the whole account. */
export async function DELETE(request: Request) {
  return api(request, async (userId) => {
    await deleteMe(userId);
    return Response.json({ ok: true });
  });
}
