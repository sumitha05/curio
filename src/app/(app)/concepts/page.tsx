import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { Badges, cardColor } from "@/components/Badges";
import { listConcepts, listTags } from "@/lib/concepts";
import { requireUserId } from "@/lib/user";
import { KIND_FILTERS, SORTS, TYPE_FILTERS } from "@/lib/types";
import { PageTransition } from "@/components/PageTransition";

export default async function ConceptsPage({ searchParams }: PageProps<"/concepts">) {
  const userId = await requireUserId();
  const params = await searchParams;
  const one = (key: string) => String((Array.isArray(params[key]) ? params[key][0] : params[key]) ?? "").trim();
  const now = { q: one("q"), tag: one("tag"), kind: one("kind"), status: one("status"), sort: one("sort") };
  const { q, tag } = now;
  const [rows, tags] = await Promise.all([listConcepts(userId, q, now), listTags(userId)]);
  const narrowed = Boolean(q || tag || now.kind || now.status);
  const filters = [now.kind, now.status, now.sort].filter(Boolean).length;
  /** This page with something changed. What is empty is left out. */
  const link = (change: Partial<typeof now>) => {
    const query = new URLSearchParams(Object.entries({ ...now, ...change }).filter(([, value]) => value)).toString();
    return query ? `/concepts?${query}` : "/concepts";
  };
  // While looking for something, the tags that match come first.
  const typed = q.replace(/^#/, "").toLowerCase();
  const isLike = (name: string) => typed !== "" && name.toLowerCase().includes(typed);
  const shownTags = [...tags.filter(isLike), ...tags.filter((name) => !isLike(name))];

  return (
    <PageTransition>
      <div className="flex flex-col gap-6 p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-4">
          <div className="min-w-60 flex-1">
            <h1 className="display text-[35px] leading-[43px]">Concepts</h1>
            <p className="text-muted">
              {narrowed ? `${rows.length} matching` : `${rows.length} ${rows.length === 1 ? "concept" : "concepts"}`}
            </p>
          </div>
          <form role="search" className="min-w-64 flex-1 md:max-w-sm">
            <input name="q" type="search" defaultValue={q} key={q} aria-label="Search concepts" placeholder="Search words or #tags" className="field !min-h-11" />
            {Object.entries(now).map(([name, value]) => name !== "q" && value && <input key={name} type="hidden" name={name} value={value} />)}
          </form>
          <Link href="/concepts/new" transitionTypes={["nav-forward"]} className="btn btn-outline">
            New concept
          </Link>
        </div>

        <details open={filters > 0 || undefined} className="group">
          <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded-full bg-raised px-4 text-sm text-soft hover:bg-chip [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal aria-hidden="true" size={16} className="text-accent" />
            Sort and filter{filters > 0 && ` · ${filters}`}
          </summary>
          <div className="flex flex-col gap-3 pt-4">
            <Options label="Sort by" options={SORTS} value={now.sort || "recent"} href={(sort) => link({ sort: sort === "recent" ? "" : sort })} />
            <Options label="Topics" options={KIND_FILTERS} value={now.kind} href={(kind) => link({ kind })} />
            <Options label="Type" options={TYPE_FILTERS} value={now.status} href={(status) => link({ status })} />
          </div>
        </details>

        {tags.length > 0 && (
          <nav aria-label="Tags" className="-mx-6 flex gap-2 overflow-x-auto px-6 md:mx-0 md:flex-wrap md:px-0">
            {shownTags.map((name) => (
              <Link
                key={name}
                href={link({ tag: name === tag ? "" : name })}
                aria-current={name === tag ? "true" : undefined}
                className={`flex min-h-10 flex-none items-center rounded-full px-4 text-sm ${name === tag ? "bg-fill text-on-fill" : "bg-raised text-soft hover:bg-chip"}`}
              >
                #{name}
              </Link>
            ))}
          </nav>
        )}

        {rows.length === 0 ? (
          <div className="empty">
            {narrowed ? (
              <p>
                Nothing matches. <Link href="/concepts" className="text-accent underline">Clear everything</Link>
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
                <Link href={`/concepts/${concept.id}`} transitionTypes={["nav-forward"]} className={`card flex h-full flex-col gap-2 p-5 ${cardColor(concept) ? `${cardColor(concept)} hover:opacity-85` : "hover:bg-raised"}`}>
                  <span className={"display text-[23px] leading-[29px]"}>{concept.title}</span>
                  <span className={cardColor(concept) ? "text-soft" : "text-muted"}>{concept.shortDescription || "Quick capture · add a description"}</span>
                  <Badges {...concept} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PageTransition>
  );
}

function Options({ label, options, value, href }: { label: string; options: readonly { value: string; label: string }[]; value: string; href: (value: string) => string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="w-16 text-[13px] text-muted">{label}</span>
      {options.map((option) => (
        <Link key={option.value} href={href(option.value)} replace scroll={false} aria-current={option.value === value ? "true" : undefined} className={`flex min-h-9 items-center rounded-full px-3.5 text-[13px] ${option.value === value ? "bg-fill text-on-fill" : "bg-raised text-soft hover:bg-chip"}`}>
          {option.label}
        </Link>
      ))}
    </div>
  );
}
