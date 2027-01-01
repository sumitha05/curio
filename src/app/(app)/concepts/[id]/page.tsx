import { Link as LinkIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { deleteConcept, startConcept } from "@/app/actions";
import { ConceptEditor } from "@/components/ConceptEditor";
import { Connections } from "@/components/Connections";
import { DeleteConcept } from "@/components/DeleteConcept";
import { PageTransition } from "@/components/PageTransition";
import { TopicSharing } from "@/components/TopicSharing";
import { Timeline } from "@/components/Timeline";
import { getConcept, listConcepts, listTags } from "@/lib/concepts";
import { siteOf } from "@/lib/link";
import { getMe } from "@/lib/people";
import { requireUserId } from "@/lib/user";

export default async function ConceptPage({ params, searchParams }: PageProps<"/concepts/[id]">) {
  const userId = await requireUserId();
  const { id } = await params;
  const { saved, added, error } = await searchParams;
  const [found, all, knownTags, me] = await Promise.all([getConcept(userId, id), listConcepts(userId), listTags(userId), getMe(userId)]);
  if (!found) notFound();
  const { concept, connections, timeline, sources, usedTypes } = found;
  const images = [...(concept.coverOnly ? [concept.coverOnly] : []), ...timeline.flatMap((entry) => entry.images)];

  return (
    <PageTransition>
      {/* The key starts it over when a Rabbit Hole becomes a Master topic. */}
      <ConceptEditor key={`${concept.id}${concept.exploreLater}`} values={concept} images={images} knownTags={knownTags}>
        {(saved || added) && (
          <p role="status" className="notice">
            {added ? "This concept already existed, so your note was added to it." : "Saved."}
          </p>
        )}
        {concept.exploreLater && (
          <form action={startConcept.bind(null, concept.id)} className="flex flex-col gap-3">
            <p className="text-[15px] text-soft">This is one of your Rabbit Holes. Starting it makes it a Master topic.</p>
            <button type="submit" className="btn btn-primary min-h-12">
              Start exploring
            </button>
          </form>
        )}
        <section className="flex flex-col gap-3">
          <h2 className="heading">Notes</h2>
          <Timeline conceptId={concept.id} title={concept.title} entries={timeline} cards={`/concepts/${concept.id}/card`} />
        </section>

        <Connections conceptId={concept.id} conceptTitle={concept.title} connections={connections} hasOthers={all.length > 1} usedTypes={usedTypes} error={typeof error === "string" ? error : undefined} />

        {sources.length > 0 && (
          <section>
            <h2 className="heading">Sources</h2>
            {sources.map(({ id, title, url }) =>
              url ? (
                <a key={id} href={url} target="_blank" rel="noreferrer" className="row !min-h-13 !gap-3.5">
                  <LinkIcon aria-hidden="true" size={18} className="flex-none text-accent" />
                  <span className="min-w-0">
                    <span className="block truncate text-[15px]">{title}</span>
                    {siteOf(url) !== title && <span className="block truncate text-[13px] text-muted">{siteOf(url)}</span>}
                  </span>
                </a>
              ) : (
                <p key={id} className="flex min-h-13 items-center text-[15px]">{title}</p>
              ),
            )}
          </section>
        )}

        {!concept.exploreLater && <TopicSharing id={concept.id} title={concept.title} isPrivate={concept.isPrivate} handle={me.isPublic ? me.handle : null} />}

        <DeleteConcept title={concept.title} action={deleteConcept.bind(null, concept.id)} />
      </ConceptEditor>
    </PageTransition>
  );
}
