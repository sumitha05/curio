import Link from "next/link";
import { listConcepts } from "@/lib/concepts";
import { requireUserId } from "@/lib/user";

export default async function ConceptsPage({ searchParams }: PageProps<"/concepts">) {
  const userId = await requireUserId();
  const params = await searchParams;
  const q = (Array.isArray(params.q) ? params.q[0] : params.q)?.trim() ?? "";

  const rows = await listConcepts(userId, q);

  return (
    <div className="flex flex-col gap-6 p-6 md:p-8">
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-60 flex-1">
          <h1 className="display text-[35px] leading-[43px]">Concepts</h1>
          <p className="text-muted">
            {q ? `${rows.length} matching "${q}"` : `${rows.length} ${rows.length === 1 ? "concept" : "concepts"}`}
          </p>
        </div>
        <form role="search" className="min-w-64 flex-1 md:max-w-sm">
          <input name="q" type="search" defaultValue={q} aria-label="Search concepts" placeholder="Search concepts" className="field !min-h-11" />
        </form>
        <Link href="/concepts/new" className="btn btn-outline">
          New concept
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-line p-8 text-muted">
          {q ? (
            <p>
              Nothing matches. <Link href="/concepts" className="text-accent underline">Clear the search</Link>
            </p>
          ) : (
            <p>
              No concepts yet. <Link href="/capture" className="text-accent underline">Capture the first thing you find</Link>
            </p>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {rows.map((concept) => (
            <li key={concept.id}>
              <Link href={`/concepts/${concept.id}`} className={`card flex h-full flex-col gap-2 p-5 ${concept.isMaster ? "bg-fill hover:opacity-90" : "hover:bg-raised"}`}>
                <span className={`display text-[23px] leading-[29px] ${concept.isMaster ? "text-on-fill" : ""}`}>{concept.title}</span>
                <span className={concept.isMaster ? "text-on-fill-soft" : "text-muted"}>{concept.shortDescription || "Quick capture · add a description"}</span>
                {concept.isMaster && <span className="text-xs font-semibold text-on-fill">Master topic</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
