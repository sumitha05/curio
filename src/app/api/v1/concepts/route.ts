import type { NextRequest } from "next/server";
import { captureConcept, listConcepts } from "@/lib/concepts";
import { api, fail, list, str } from "@/lib/mobile";

export async function GET(request: NextRequest) {
  const { q, ...options } = Object.fromEntries(request.nextUrl.searchParams);
  return api(request, async (userId) => Response.json(await listConcepts(userId, q, options)));
}

export async function POST(request: NextRequest) {
  return api(request, async (userId, body) => {
    const sameName = str(body, "sameName");
    const saved = await captureConcept(userId, {
      conceptId: str(body, "conceptId"),
      title: str(body, "title"),
      shortDescription: str(body, "shortDescription"),
      detailedNotes: str(body, "detailedNotes"),
      status: str(body, "status"),
      isMaster: body.isMaster === true,
      exploreLater: body.exploreLater === true,
      tags: list(body, "tags") ?? [],
      sourceUrl: str(body, "sourceUrl"),
      fromConceptId: str(body, "fromConceptId"),
      newId: str(body, "newId"),
      noteId: str(body, "noteId"),
      at: str(body, "at"),
      sameName: sameName === "new" || sameName === "ask" ? sameName : "merge",
    });
    return saved ? Response.json(saved) : fail("title", 400);
  });
}
