import { and, desc, eq, ilike, or } from "drizzle-orm";
import Link from "next/link";
import { getDb } from "@/db";
import { concepts } from "@/db/schema";
import { requireUserId } from "@/lib/user";

export default async function ConceptsPage({ searchParams }: PageProps<"/concepts">) {
  const userId = await requireUserId();
  const params = await searchParams;
  const q = (Array.isArray(params.q) ? params.q[0] : params.q)?.trim() ?? "";

  const db = await getDb();
  const pattern = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
  const rows = await db
    .select({ id: concepts.id, title: concepts.title, shortDescription: concepts.shortDescription })
    .from(concepts)
    .where(
      and(
        eq(concepts.userId, userId),
        q
          ? or(ilike(concepts.title, pattern), ilike(concepts.shortDescription, pattern), ilike(concepts.detailedNotes, pattern))
          : undefined,
      ),
    )
    .orderBy(desc(concepts.updatedAt));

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
          <input name="q" type="search" defaultValue={q} aria-label="Search concepts" placeholder="Search concepts" className="field !min-h-11 !bg-panel" />
        </form>
        <Link href="/concepts/new" className="btn btn-outline">
          New concept
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-dash p-8 text-muted">
          {q ? (
            <p>
              Nothing matches. <Link href="/concepts" className="text-white underline">Clear the search</Link>
            </p>
          ) : (
            <p>
              No concepts yet. <Link href="/capture" className="text-white underline">Capture the first thing you find</Link>
            </p>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {rows.map((concept) => (
            <li key={concept.id}>
              <Link href={`/concepts/${concept.id}`} className="flex h-full flex-col gap-2 rounded-[14px] bg-panel p-5 hover:bg-raised">
                <span className="display text-[23px] leading-[29px]">{concept.title}</span>
                <span className="text-muted">{concept.shortDescription || "Quick capture · add a description"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
