import { api } from "@/lib/mobile";
import { addSamples, keepSamples, removeSamples } from "@/lib/samples";

export async function POST(request: Request) {
  return api(request, async (userId) => {
    await addSamples(userId);
    return Response.json({ ok: true });
  });
}

/** Keeps them, as topics like any other. */
export async function PATCH(request: Request) {
  return api(request, async (userId) => {
    await keepSamples(userId);
    return Response.json({ ok: true });
  });
}

export async function DELETE(request: Request) {
  return api(request, async (userId) => {
    await removeSamples(userId);
    return Response.json({ ok: true });
  });
}
