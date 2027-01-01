import { Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { createRelationship, deleteRelationship, updateRelationship } from "@/app/actions";
import { ConceptPicker } from "@/components/ConceptPicker";
import { DEFAULT_RELATIONSHIP_TYPES } from "@/lib/relationships";

export type Connection = { id: string; outgoing: boolean; type: string; explanation: string; otherId: string; otherTitle: string };

const ERRORS: Record<string, string> = {
  missing: "Pick a concept and a relationship type.",
  self: "A concept can't be connected to itself.",
  duplicate: "That connection already exists.",
};

export function Connections({
  conceptId,
  conceptTitle,
  connections,
  hasOthers,
  usedTypes,
  error,
}: {
  conceptId: string;
  conceptTitle: string;
  connections: Connection[];
  hasOthers: boolean;
  usedTypes: string[];
  error?: string;
}) {
  const types = [...new Set([...DEFAULT_RELATIONSHIP_TYPES, ...usedTypes])];
  return (
    <section id="connections" className="flex scroll-mt-6 flex-col gap-3">
      <h2 className="heading">Connections</h2>
      <datalist id="relationship-types">
        {types.map((type) => (
          <option key={type} value={type} />
        ))}
      </datalist>
      {error && ERRORS[error] && (
        <p role="alert" className="notice">
          {ERRORS[error]}
        </p>
      )}

      {connections.length === 0 && <p className="text-[15px] text-muted">Not connected to anything yet.</p>}
      <ul>
        {connections.map((c) => (
          <li key={c.id} className="relative pl-[26px] before:absolute before:top-0 before:bottom-0 before:left-[5px] before:w-[1.5px] before:bg-line first:before:top-7 last:before:bottom-auto last:before:h-7 only:before:hidden">
            <span aria-hidden="true" className="absolute top-[22px] left-0 size-3 rounded-full bg-accent shadow-[0_0_10px_color-mix(in_srgb,var(--accent)_50%,transparent)]" />
            <details className="group">
              <summary className="flex cursor-default list-none items-center [&::-webkit-details-marker]:hidden">
                <Link href={`/concepts/${c.otherId}`} transitionTypes={["nav-forward"]} className="flex min-h-[58px] min-w-0 flex-1 flex-col justify-center py-2 hover:opacity-75">
                  <span className="text-[13px] text-muted">{c.outgoing ? `${c.type} →` : `← ${c.type}`}</span>
                  <span className="text-base font-semibold">{c.otherTitle}</span>
                  {c.explanation && <span className="text-muted">{c.explanation}</span>}
                </Link>
                <span className="icon-button !text-muted">
                  <Pencil aria-hidden="true" size={16} />
                  <span className="sr-only">Edit connection to {c.otherTitle}</span>
                </span>
              </summary>
              <div className="flex flex-col gap-2 pb-3.5">
                <form action={updateRelationship.bind(null, c.id, conceptId)} className="flex flex-col gap-2.5">
                  <input name="relationshipType" list="relationship-types" required defaultValue={c.type} aria-label="Relationship type" className="field" />
                  <input name="explanation" defaultValue={c.explanation} aria-label="Explanation" placeholder="Why are these connected? (optional)" className="field" />
                  <button type="submit" className="btn btn-secondary">
                    Save connection
                  </button>
                </form>
                <form action={deleteRelationship.bind(null, c.id, conceptId)} className="flex">
                  <button type="submit" className="btn flex-1 text-muted hover:text-accent">
                    Remove connection
                  </button>
                </form>
              </div>
            </details>
          </li>
        ))}
      </ul>

      {!hasOthers ? (
        <p className="text-muted">Capture another concept to connect this one to.</p>
      ) : (
        <details className="group" open={Boolean(error)}>
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-[14px] bg-field px-4 text-muted group-open:hidden hover:text-ink [&::-webkit-details-marker]:hidden">
          <Plus aria-hidden="true" size={18} className="text-accent" />
          Connect to another concept
        </summary>
        <form action={createRelationship.bind(null, conceptId)} className="card flex flex-col gap-3 p-4">
          <p className="font-semibold">Connect “{conceptTitle}” to…</p>
          <div className="flex flex-col gap-2">
            <label htmlFor="relationshipType" className="label">
              Relationship
            </label>
            <input id="relationshipType" name="relationshipType" list="relationship-types" required placeholder="Causes, Influences, or type your own" className="field" />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="targetId" className="label">
              Concept
            </label>
            <ConceptPicker name="targetId" id="targetId" placeholder="Search your concepts" excludeId={conceptId} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="explanation" className="label">
              Explanation <span className="text-muted">· optional</span>
            </label>
            <input id="explanation" name="explanation" placeholder="Why are these connected?" className="field" />
          </div>
          <div>
            <button type="submit" className="btn btn-outline">
              Connect
            </button>
          </div>
        </form>
        </details>
      )}
    </section>
  );
}
