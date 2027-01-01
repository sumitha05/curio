import { EmptyBrain } from "@/components/EmptyBrain";
import { GraphView } from "@/components/GraphView";
import { getGraph } from "@/lib/concepts";
import { requireUserId } from "@/lib/user";
import { PageTransition } from "@/components/PageTransition";

export default async function UniversePage() {
  const graph = await getGraph(await requireUserId());

  if (graph.concepts.length === 0) {
    return (
      <PageTransition>
        <EmptyBrain />
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <GraphView {...graph} />
    </PageTransition>
  );
}
