import Link from "next/link";
import { type Discovery, getDiscoveries } from "@/lib/concepts";
import { requireUserId } from "@/lib/user";
import { PageTransition } from "@/components/PageTransition";

export default async function DiscoveriesPage() {
  const masters = await getDiscoveries(await requireUserId());

  return (
    <PageTransition>
      <div className="flex flex-col gap-6 p-6 md:p-8">
        <div>
          <h1 className="display text-[35px] leading-[43px]">Discoveries</h1>
          <p className="text-muted">Your Master topics, and what each one led you to.</p>
        </div>

        {masters.length === 0 ? (
          <p className="max-w-xl empty">
            No Master topics yet.{" "}
            <Link href="/capture" className="text-accent underline">
              Capture one
            </Link>{" "}
            with “Master topic” selected, or open a saved concept and change its topic type.
          </p>
        ) : (
          <ul className="flex max-w-3xl flex-col gap-4">
            {masters.map((master) => {
              const { discoveries } = master;
              return (
                <li key={master.id} className="card flex flex-col overflow-hidden">
                  <div className="flex flex-wrap items-center gap-3 bg-tint px-5 py-4">
                    <div className="min-w-52 flex-1">
                      <h2 className="display text-[26px] leading-[32px]">
                        <Link href={`/concepts/${master.id}`} transitionTypes={["nav-forward"]} className="hover:underline">
                          {master.title}
                        </Link>
                      </h2>
                      {master.shortDescription && <p className="text-soft">{master.shortDescription}</p>}
                    </div>
                    <Link href={`/capture?from=${master.id}`} aria-label={`Add a discovery to ${master.title}`} className="btn btn-primary">
                      Add discovery
                    </Link>
                  </div>
                  <div className="p-5">{discoveries.length > 0 ? <Trail discoveries={discoveries} /> : <p className="text-muted">Nothing found from here yet.</p>}</div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </PageTransition>
  );
}

function Trail({ discoveries }: { discoveries: Discovery[] }) {
  return (
    <ol className="flex flex-col border-l border-line pl-4">
      {discoveries.map((topic) => (
        <li key={topic.id}>
          <Link href={`/concepts/${topic.id}`} transitionTypes={["nav-forward"]} className="flex min-h-11 items-center gap-2 hover:underline">
            {topic.title}
            {topic.isMaster && <span className="rounded-full bg-fill px-2 py-0.5 text-xs text-on-fill">Master topic</span>}
          </Link>
          {topic.discoveries.length > 0 && <Trail discoveries={topic.discoveries} />}
        </li>
      ))}
    </ol>
  );
}
