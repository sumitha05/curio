import { and, asc, eq, ne, or } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteConcept, updateConcept } from "@/app/actions";
import { ConceptFields } from "@/components/ConceptFields";
import { type Connection, Connections } from "@/components/Connections";
import { DeleteConcept } from "@/components/DeleteConcept";
import { getDb } from "@/db";
import { concepts, conceptSources, relationships, sources } from "@/db/schema";
import { requireUserId } from "@/lib/user";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ConceptPage({ params, searchParams }: PageProps<"/concepts/[id]">) {
  const userId = await requireUserId();
  const { id } = await params;
  const { saved, added, error } = await searchParams;
  if (!UUID.test(id)) notFound();

  const db = await getDb();
  const [concept] = await db
    .select()
    .from(concepts)
    .where(and(eq(concepts.id, id), eq(concepts.userId, userId)));
  if (!concept) notFound();

  const linkedSources = await db
    .select({ id: sources.id, title: sources.title, url: sources.url })
    .from(conceptSources)
    .innerJoin(sources, eq(conceptSources.sourceId, sources.id))
    .where(eq(conceptSources.conceptId, id));

  const [others, relationshipRows, typeRows] = await Promise.all([
    db
      .select({ id: concepts.id, title: concepts.title })
      .from(concepts)
      .where(and(eq(concepts.userId, userId), ne(concepts.id, id)))
      .orderBy(asc(concepts.title)),
    db
      .select()
      .from(relationships)
      .where(and(eq(relationships.userId, userId), or(eq(relationships.sourceConceptId, id), eq(relationships.targetConceptId, id))))
      .orderBy(asc(relationships.createdAt)),
    db.selectDistinct({ type: relationships.relationshipType }).from(relationships).where(eq(relationships.userId, userId)),
  ]);
  const titles = new Map(others.map((o) => [o.id, o.title]));
  const connections: Connection[] = relationshipRows.map((r) => {
    const outgoing = r.sourceConceptId === id;
    const otherId = outgoing ? r.targetConceptId : r.sourceConceptId;
    return { id: r.id, outgoing, type: r.relationshipType, explanation: r.explanation, otherId, otherTitle: titles.get(otherId) ?? "" };
  });

  return (
    <div className="flex max-w-2xl flex-col gap-6 p-6 md:p-8">
      <Link href="/concepts" className="text-muted hover:text-white">
        ← Concepts
      </Link>
      {(saved || added) && (
        <p role="status" className="rounded-[4px] bg-raised px-4 py-3 text-soft">
          {added ? "This concept already existed, so your note was added to it." : "Saved."}
        </p>
      )}
      <form action={updateConcept.bind(null, concept.id)} className="flex flex-col gap-5">
        <ConceptFields full values={concept} />
        <div>
          <button type="submit" className="btn btn-primary">
            Save changes
          </button>
        </div>
      </form>

      <Connections
        conceptId={concept.id}
        conceptTitle={concept.title}
        connections={connections}
        others={others}
        usedTypes={typeRows.map((t) => t.type)}
        error={typeof error === "string" ? error : undefined}
      />

      <section className="flex flex-col gap-2">
        <h2 className="eyebrow">Sources</h2>
        {linkedSources.length === 0 ? (
          <p className="rounded-[14px] border border-dashed border-dash p-4 text-muted">No sources linked yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {linkedSources.map((source) => (
              <li key={source.id} className="rounded-[10px] bg-panel p-3">
                {source.url ? (
                  <a href={source.url} target="_blank" rel="noreferrer" className="underline">
                    {source.title}
                  </a>
                ) : (
                  source.title
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <DeleteConcept title={concept.title} action={deleteConcept.bind(null, concept.id)} />
    </div>
  );
}
