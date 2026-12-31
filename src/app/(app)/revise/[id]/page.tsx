import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { reviseConcept } from "@/app/actions";
import { PageTransition } from "@/components/PageTransition";
import { Timeline } from "@/components/Timeline";
import { getConcept } from "@/lib/concepts";
import { requireUserId } from "@/lib/user";

/** Going back over a topic: first try to remember it, then check the notes. */
export default async function RevisePage({ params }: PageProps<"/revise/[id]">) {
  const { id } = await params;
  const found = await getConcept(await requireUserId(), id);
  if (!found?.concept.isMaster) notFound();
  const { concept, connections, timeline } = found;
  const empty = !concept.shortDescription && timeline.length === 0 && connections.length === 0;

  return (
    <PageTransition>
      <div className="flex max-w-2xl flex-col gap-6 p-6 md:p-8">
        <Link href="/discoveries" transitionTypes={["nav-back"]} aria-label="Back to Curios" className="-mt-2 -ml-3 flex size-11 items-center justify-center self-start rounded-full text-accent hover:bg-raised">
          <ChevronLeft aria-hidden="true" size={26} />
        </Link>
        <div>
          <h1 className="display text-[40px] leading-[46px]">{concept.title}</h1>
          <p className="text-soft">What do you remember about it? Say it in your own words first.</p>
        </div>
        <details className="group flex flex-col gap-6">
          <summary className="btn btn-primary list-none group-open:hidden [&::-webkit-details-marker]:hidden">Show my notes</summary>
          <div className="flex flex-col gap-6">
            {empty && <p className="empty">You haven’t written anything about this topic yet.</p>}
            {concept.shortDescription && <p className="card p-5 break-words whitespace-pre-wrap">{concept.shortDescription}</p>}
            {timeline.length > 0 && <Timeline title={concept.title} entries={timeline} />}
            {connections.length > 0 && (
              <ul className="card flex flex-col gap-3 p-5">
                {connections.map((c) => (
                  <li key={c.id}>
                    <span className="block text-xs text-muted">{c.outgoing ? `${c.type} →` : `← ${c.type}`}</span>
                    {c.otherTitle}
                  </li>
                ))}
              </ul>
            )}
            <form action={reviseConcept.bind(null, concept.id)} className="flex flex-wrap gap-3">
              <button type="submit" name="remembered" value="yes" className="btn btn-primary min-h-12 flex-1">
                I remembered it
              </button>
              <button type="submit" name="remembered" value="no" className="btn btn-secondary min-h-12 flex-1">
                Not quite
              </button>
            </form>
            <Link href={`/concepts/${concept.id}`} transitionTypes={["nav-forward"]} className="self-center text-muted hover:text-accent">
              Open full note
            </Link>
          </div>
        </details>
      </div>
    </PageTransition>
  );
}
