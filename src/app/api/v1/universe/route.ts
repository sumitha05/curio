import { getGraph } from "@/lib/concepts";
import { placed } from "@/lib/graph";
import { api } from "@/lib/mobile";
import { getBrainColor } from "@/lib/people";

export async function GET(request: Request) {
  return api(request, async (userId) => {
    const [graph, color] = await Promise.all([getGraph(userId), getBrainColor(userId)]);
    return Response.json(placed(graph, color));
  });
}
