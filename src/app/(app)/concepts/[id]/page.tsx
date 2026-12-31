import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteConcept, updateConcept } from "@/app/actions";
import { ConceptFields } from "@/components/ConceptFields";
import { Connections } from "@/components/Connections";
import { ConceptImages } from "@/components/ConceptImages";
import { DeleteConcept } from "@/components/DeleteConcept";
import { getConcept, listConcepts } from "@/lib/concepts";
import { requireUserId } from "@/lib/user";
import { PageTransition } from "@/components/PageTransition";

export default async function ConceptPage({ params, searchParams }: PageProps<"/concepts/[id]">) {
  const userId = await requireUserId();
  const { id } = await params;
  const { saved, added, error } = await searchParams;
  const [found, all] = await Promise.all([getConcept(userId, id), listConcepts(userId)]);
  if (!found) notFound();
  const { concept, connections, images, sources, usedTypes } = found;

  return (
    <PageTransition>
      <div className="flex max-w-2xl flex-col gap-6 p-6 md:p-8">
        <Link href="/concepts" transitionTypes={["nav-back"]} className="text-muted hover:text-accent">
          ← Concepts
        </Link>
        {(saved || added) && (
          <p role="status" className="notice">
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

        <ConceptImages conceptId={concept.id} conceptTitle={concept.title} images={images} />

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
