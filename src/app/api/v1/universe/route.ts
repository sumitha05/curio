import { getGraph } from "@/lib/concepts";
import { BRAIN, layoutGraph, NODE_HEIGHT, nodeWidth } from "@/lib/graph";
import { api } from "@/lib/mobile";

/** The graph with each topic's place around the brain worked out here, so the phone only has to draw it. The brain's middle is 0, 0, 0. */
export async function GET(request: Request) {
  return api(request, async (userId) => {
    const graph = await getGraph(userId);
    const at = layoutGraph(graph.concepts, graph.relationships);
    return Response.json({
      brain: BRAIN,
      concepts: graph.concepts.map((c) => ({ ...c, ...at.get(c.id)!, width: nodeWidth(c), height: NODE_HEIGHT })),
      relationships: graph.relationships,
    });
  });
}
