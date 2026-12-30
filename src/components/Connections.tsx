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
  others,
  usedTypes,
  error,
}: {
  conceptId: string;
  conceptTitle: string;
  connections: Connection[];
  others: { id: string; title: string }[];
  usedTypes: string[];
  error?: string;
}) {
  const types = [...new Set([...DEFAULT_RELATIONSHIP_TYPES, ...usedTypes])];
  return (
    <section id="connections" className="flex scroll-mt-6 flex-col gap-3">
      <h2 className="eyebrow">Connections</h2>
      <datalist id="relationship-types">
        {types.map((type) => (
          <option key={type} value={type} />
        ))}
      </datalist>
      {error && ERRORS[error] && (
        <p role="alert" className="rounded-[4px] bg-raised px-4 py-3 text-white">
          {ERRORS[error]}
        </p>
      )}

      {connections.length === 0 && <p className="rounded-[14px] border border-dashed border-dash p-4 text-muted">Not connected to anything yet.</p>}
      {connections.map((c) => (
        <details key={c.id} className="rounded-[10px] bg-panel">
          <summary className="flex min-h-11 cursor-pointer flex-col justify-center gap-0.5 p-3">
            <span className="text-xs text-muted">{c.outgoing ? `${c.type} →` : `← ${c.type}`}</span>
            <span className="font-medium">{c.otherTitle}</span>
            {c.explanation && <span className="text-muted">{c.explanation}</span>}
          </summary>
          <div className="flex flex-col gap-3 p-3 pt-0">
            <form action={updateRelationship.bind(null, c.id, conceptId)} className="flex flex-col gap-3">
              <input name="relationshipType" list="relationship-types" required defaultValue={c.type} aria-label="Relationship type" className="field" />
              <input name="explanation" defaultValue={c.explanation} aria-label="Explanation" placeholder="Why are these connected? (optional)" className="field" />
              <div>
                <button type="submit" className="btn btn-secondary">
                  Save connection
                </button>
              </div>
            </form>
            <form action={deleteRelationship.bind(null, c.id, conceptId)}>
              <button type="submit" className="btn px-0 text-muted hover:text-white">
                Remove connection
              </button>
            </form>
          </div>
        </details>
      ))}

      {others.length === 0 ? (
        <p className="text-muted">Capture another concept to connect this one to.</p>
      ) : (
        <form action={createRelationship.bind(null, conceptId)} className="flex flex-col gap-3 rounded-[14px] bg-panel p-4">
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
              Explanation <span className="text-dim">· optional</span>
            </label>
            <input id="explanation" name="explanation" placeholder="Why are these connected?" className="field" />
          </div>
          <div>
            <button type="submit" className="btn btn-outline">
              Connect
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
