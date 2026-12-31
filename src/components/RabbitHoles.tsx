import Link from "next/link";
import { startConcept } from "@/app/actions";
import type { getRabbitHoles } from "@/lib/concepts";
import { siteOf } from "@/lib/link";

type Hole = Awaited<ReturnType<typeof getRabbitHoles>>[number];
const FIRST = 4; // the rest open on request, so the Master topics stay close

/** What was saved to explore later. */
export function RabbitHoles({ holes }: { holes: Hole[] }) {
  const rest = holes.slice(FIRST);
  return (
    <section id="rabbit-holes" aria-label="Rabbit Holes" className="card flex max-w-3xl scroll-mt-6 flex-col gap-1 p-5">
      <h2 className="display text-[26px] leading-[32px]">Rabbit Holes</h2>
      {holes.length === 0 ? (
        <p className="text-muted">Nothing waiting. To keep something for later, choose “Explore later” in Quick Capture.</p>
      ) : (
        <>
          <p className="text-muted">Saved to explore later.</p>
          <Holes holes={holes.slice(0, FIRST)} />
          {rest.length > 0 && (
            <details className="group">
              <summary className="flex min-h-11 cursor-pointer items-center text-accent group-open:hidden">Show {rest.length} more</summary>
              <Holes holes={rest} />
            </details>
          )}
        </>
      )}
    </section>
  );
}

function Holes({ holes }: { holes: Hole[] }) {
  return (
    <ul className="flex flex-col">
      {holes.map((hole) => {
        const about = [hole.from && `From ${hole.from}`, hole.url && siteOf(hole.url)].filter(Boolean).join(" · ") || hole.shortDescription;
        return (
          <li key={hole.id} className="flex min-h-16 items-center gap-3 py-2">
            <Link href={`/concepts/${hole.id}`} transitionTypes={["nav-forward"]} className="flex min-h-11 min-w-0 flex-1 flex-col justify-center hover:underline">
              <span className="font-semibold">{hole.title}</span>
              {about && <span className="truncate text-[13px] text-muted">{about}</span>}
            </Link>
            <form action={startConcept.bind(null, hole.id)}>
              <button type="submit" aria-label={`Start exploring ${hole.title}`} className="btn btn-secondary !px-4 whitespace-nowrap">
                Start exploring
              </button>
            </form>
          </li>
        );
      })}
    </ul>
  );
}
