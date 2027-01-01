import type { NextRequest } from "next/server";
import { api, fail, str } from "@/lib/mobile";
import { addPost, postOfNote } from "@/lib/people";

const STATUS = { "not-found": 404, "profile-needed": 403, "topic-private": 400, "too-many-posts": 429 };

/** Whether one of your notes is in Synapse. */
export async function GET(request: NextRequest) {
  return api(request, async (userId) => Response.json({ id: await postOfNote(userId, request.nextUrl.searchParams.get("note") ?? "") }));
}

export async function POST(request: Request) {
  return api(request, async (userId, body) => {
    const added = await addPost(userId, str(body, "note"));
    return typeof added === "string" ? fail(added, STATUS[added]) : Response.json(added);
  });
}
