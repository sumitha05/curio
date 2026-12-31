import Link from "next/link";
import { GraphView } from "@/components/GraphView";
import { getGraph } from "@/lib/concepts";
import { requireUserId } from "@/lib/user";
import { PageTransition } from "@/components/PageTransition";

export default async function UniversePage() {
  const graph = await getGraph(await requireUserId());

  if (graph.concepts.length === 0) {
    return (
      <PageTransition>
        <div className="flex flex-col gap-6 p-6 md:p-8">
          <h1 className="display text-[35px] leading-[43px]">Universe</h1>
          <p className="max-w-xl empty">
            Your universe is empty. <Link href="/capture" className="text-accent underline">Capture the first thing you find</Link> and it appears here.
          </p>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <GraphView {...graph} />
    </PageTransition>
  );
}
