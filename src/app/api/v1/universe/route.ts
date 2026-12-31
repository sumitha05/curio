import ELK, { type ElkNode } from "elkjs/lib/elk.bundled.js";
import { getGraph } from "@/lib/concepts";
import { GRAPH_LAYOUT, NODE_HEIGHT, nodeWidth } from "@/lib/graph";
import { api } from "@/lib/mobile";

/** The graph with positions worked out here, so the phone only has to draw it. */
export async function GET(request: Request) {
  return api(request, async (userId) => {
    const graph = await getGraph(userId);
    const layout: ElkNode = await new ELK().layout({
      id: "root",
      layoutOptions: GRAPH_LAYOUT,
      children: graph.concepts.map((c) => ({ id: c.id, width: nodeWidth(c.title), height: NODE_HEIGHT })),
      edges: graph.relationships.map((r) => ({ id: r.id, sources: [r.source], targets: [r.target] })),
    });
    const at = new Map((layout.children ?? []).map((n) => [n.id, n]));
    return Response.json({
      width: layout.width ?? 0,
      height: layout.height ?? 0,
      concepts: graph.concepts.map((c) => ({ ...c, x: at.get(c.id)?.x ?? 0, y: at.get(c.id)?.y ?? 0, width: nodeWidth(c.title), height: NODE_HEIGHT })),
      relationships: graph.relationships,
    });
  });
}
