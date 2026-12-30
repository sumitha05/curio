import { eq } from "drizzle-orm";
import Link from "next/link";
import { GraphView } from "@/components/GraphView";
import { getDb } from "@/db";
import { concepts, relationships } from "@/db/schema";
import { requireUserId } from "@/lib/user";

export default async function UniversePage() {
  const userId = await requireUserId();
  const db = await getDb();
  const [conceptRows, relationshipRows] = await Promise.all([
    db
      .select({ id: concepts.id, title: concepts.title, shortDescription: concepts.shortDescription })
      .from(concepts)
      .where(eq(concepts.userId, userId)),
    db
      .select({
        id: relationships.id,
        source: relationships.sourceConceptId,
        target: relationships.targetConceptId,
        type: relationships.relationshipType,
        explanation: relationships.explanation,
      })
      .from(relationships)
      .where(eq(relationships.userId, userId)),
  ]);

  if (conceptRows.length === 0) {
    return (
      <div className="flex flex-col gap-6 p-6 md:p-8">
        <h1 className="display text-[35px] leading-[43px]">Universe</h1>
        <p className="max-w-xl rounded-[14px] border border-dashed border-dash p-8 text-muted">
          Your universe is empty. <Link href="/capture" className="text-white underline">Capture the first thing you find</Link> and it appears here.
        </p>
      </div>
    );
  }

  return <GraphView concepts={conceptRows} relationships={relationshipRows} />;
}
