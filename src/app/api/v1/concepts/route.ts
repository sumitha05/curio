import type { NextRequest } from "next/server";
import { captureConcept, listConcepts } from "@/lib/concepts";
import { api, fail, str } from "@/lib/mobile";

export async function GET(request: NextRequest) {
  return api(request, async (userId) => Response.json(await listConcepts(userId, request.nextUrl.searchParams.get("q") ?? "")));
}

export async function POST(request: NextRequest) {
  return api(request, async (userId, body) => {
    const saved = await captureConcept(userId, {
      conceptId: str(body, "conceptId"),
      title: str(body, "title"),
      shortDescription: str(body, "shortDescription"),
      detailedNotes: str(body, "detailedNotes"),
      status: str(body, "status"),
      isMaster: body.isMaster === true,
      sourceUrl: str(body, "sourceUrl"),
      fromConceptId: str(body, "fromConceptId"),
    });
    return saved ? Response.json(saved) : fail("title", 400);
  });
}
