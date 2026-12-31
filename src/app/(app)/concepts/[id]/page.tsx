import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteConcept, startConcept } from "@/app/actions";
import { ConceptEditor } from "@/components/ConceptEditor";
import { Connections } from "@/components/Connections";
import { DeleteConcept } from "@/components/DeleteConcept";
import { Timeline } from "@/components/Timeline";
import { getConcept, listConcepts, listTags } from "@/lib/concepts";
import { requireUserId } from "@/lib/user";
import { PageTransition } from "@/components/PageTransition";

export default async function ConceptPage({ params, searchParams }: PageProps<"/concepts/[id]">) {
  const userId = await requireUserId();
  const { id } = await params;
  const { saved, added, error } = await searchParams;
  const [found, all, knownTags] = await Promise.all([getConcept(userId, id), listConcepts(userId), listTags(userId)]);
  if (!found) notFound();
  const { concept, connections, timeline, sources, usedTypes } = found;

  return (
    <PageTransition>
      <div className="flex max-w-2xl flex-col gap-6 p-6 md:p-8">
        <Link href="/concepts" transitionTypes={["nav-back"]} aria-label="Back to Concepts" className="-mt-2 -ml-3 flex size-11 items-center justify-center self-start rounded-full text-accent hover:bg-raised">
          <ChevronLeft aria-hidden="true" size={26} />
        </Link>
        {/* The key starts it over when a Rabbit Hole becomes a Master topic. */}
        <ConceptEditor key={`${concept.id}${concept.exploreLater}`} values={concept} knownTags={knownTags} />
        {(saved || added) && (
          <p role="status" className="notice">
            {added ? "This concept already existed, so your note was added to it." : "Saved."}
          </p>
        )}
        {concept.exploreLater && (
          <form action={startConcept.bind(null, concept.id)} className="card flex flex-wrap items-center gap-3 p-5">
            <p className="min-w-52 flex-1 text-soft">This is one of your Rabbit Holes. Starting it makes it a Master topic.</p>
            <button type="submit" className="btn btn-primary">
              Start exploring
            </button>
          </form>
        )}
        <section className="flex flex-col gap-3">
          <h2 className="eyebrow">Notes</h2>
          <Timeline conceptId={concept.id} title={concept.title} entries={timeline} />
        </section>

        <Connections
          conceptId={concept.id}
          conceptTitle={concept.title}
          connections={connections}
          hasOthers={all.length > 1}
          usedTypes={usedTypes}
          error={typeof error === "string" ? error : undefined}
        />

        <section className="flex flex-col gap-2">
          <h2 className="eyebrow">Sources</h2>
          {sources.length === 0 ? (
            <p className="empty">No sources linked yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {sources.map((source) => (
                <li key={source.id} className="card p-3">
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
    </PageTransition>
  );
}
