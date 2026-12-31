import Link from "next/link";
import { type Discovery, getDiscoveries } from "@/lib/concepts";
import { requireUserId } from "@/lib/user";

export default async function DiscoveriesPage() {
  const masters = await getDiscoveries(await requireUserId());

  return (
    <div className="flex flex-col gap-6 p-6 md:p-8">
      <div>
        <h1 className="display text-[35px] leading-[43px]">Discoveries</h1>
        <p className="text-muted">Your Master topics, and what each one led you to.</p>
      </div>

      {masters.length === 0 ? (
        <p className="max-w-xl rounded-[14px] border border-dashed border-dash p-8 text-muted">
          No Master topics yet.{" "}
          <Link href="/capture" className="text-white underline">
            Capture one
          </Link>{" "}
          with “Master topic” selected, or open a saved concept and change its topic type.
        </p>
      ) : (
        <ul className="flex max-w-3xl flex-col gap-4">
          {masters.map((master) => {
            const { discoveries } = master;
            return (
              <li key={master.id} className="flex flex-col gap-4 rounded-[14px] bg-panel p-5">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-52 flex-1">
                    <h2 className="display text-[26px] leading-[32px]">
                      <Link href={`/concepts/${master.id}`} className="hover:underline">
                        {master.title}
                      </Link>
                    </h2>
                    {master.shortDescription && <p className="text-muted">{master.shortDescription}</p>}
                  </div>
                  <Link href={`/capture?from=${master.id}`} aria-label={`Add a discovery to ${master.title}`} className="btn btn-secondary">
                    Add discovery
                  </Link>
                </div>
                {discoveries.length > 0 ? <Trail discoveries={discoveries} /> : <p className="text-muted">Nothing found from here yet.</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Trail({ discoveries }: { discoveries: Discovery[] }) {
  return (
    <ol className="flex flex-col border-l border-dash pl-4">
      {discoveries.map((topic) => (
        <li key={topic.id}>
          <Link href={`/concepts/${topic.id}`} className="flex min-h-11 items-center gap-2 hover:underline">
            {topic.title}
            {topic.isMaster && <span className="rounded-full bg-chip px-2 py-0.5 text-xs text-soft">Master topic</span>}
          </Link>
          {topic.discoveries.length > 0 && <Trail discoveries={topic.discoveries} />}
        </li>
      ))}
    </ol>
  );
}
