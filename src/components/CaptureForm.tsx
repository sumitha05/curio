"use client";

import { useRef, useState } from "react";
import { createConcept, searchConcepts } from "@/app/actions";
import { type ConceptMatch, ConceptPicker } from "@/components/ConceptPicker";
import { TopicKind } from "@/components/TopicKind";

type Match = { id: string; title: string; shortDescription: string; isMaster: boolean };

export function CaptureForm({ exploring }: { exploring?: ConceptMatch | null }) {
  const [title, setTitle] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const [existing, setExisting] = useState<Match | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(0);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  // Look through saved concepts while typing, so an existing topic can be added to.
  function onTitleChange(value: string) {
    setTitle(value);
    if (timer.current) clearTimeout(timer.current);
    const request = ++latest.current;
    if (value.trim().length < 2) {
      setMatches([]);
      return;
    }
    timer.current = setTimeout(async () => {
      const found = await searchConcepts(value);
      if (request === latest.current) setMatches(found);
    }, 200);
  }

  function pick(match: Match) {
    latest.current++;
    setExisting(match);
    setMatches([]);
    setTimeout(() => noteRef.current?.focus(), 0);
  }

  function clear() {
    setExisting(null);
    setTitle("");
    setTimeout(() => titleRef.current?.focus(), 0);
  }

  return (
    <form action={createConcept} aria-label="Quick Capture" className="flex flex-col gap-5">
      {existing ? (
        <div className="flex flex-col gap-2">
          <span className="font-semibold">Adding to a concept you already have</span>
          <div className="flex min-h-14 items-center gap-3 rounded-[14px] bg-raised px-4 ring-2 ring-accent">
            <span className="min-w-0 flex-1 truncate text-xl font-medium">{existing.title}</span>
            <button type="button" onClick={clear} className="min-h-11 cursor-pointer text-muted hover:text-accent">
              Change
            </button>
          </div>
          <input type="hidden" name="conceptId" value={existing.id} />
          <input type="hidden" name="title" value={existing.title} />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <label htmlFor="title" className="font-semibold">
            What did you find?
          </label>
          <input
            ref={titleRef}
            id="title"
            name="title"
            required
            autoFocus
            autoComplete="off"
            value={title}
            onChange={(event) => onTitleChange(event.target.value)}
            className="field !min-h-14 text-xl font-medium"
          />
          {matches.length > 0 ? (
            <div className="flex flex-col gap-1">
              <span className="text-[13px] text-muted">Already in Curio. Pick one to add to it:</span>
              <ul className="overflow-hidden rounded-[14px] border border-line bg-panel">
                {matches.map((match) => (
                  <li key={match.id}>
                    <button type="button" onClick={() => pick(match)} className="flex min-h-11 w-full cursor-pointer flex-col justify-center px-4 py-2 text-left hover:bg-chip">
                      <span className="font-medium">{match.title}</span>
                      {match.shortDescription && <span className="truncate text-[13px] text-muted">{match.shortDescription}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <span className="text-[13px] text-muted">Only the term is required. Everything else can wait.</span>
          )}
        </div>
      )}

      {existing?.isMaster ? <p className="text-sm text-muted">This is a Master topic.</p> : <TopicKind />}

      <div className="flex flex-col gap-2">
        <label htmlFor="shortDescription" className="label">
          {existing ? "What's new about it?" : "Short note"} <span className="text-muted">· optional</span>
        </label>
        <textarea
          ref={noteRef}
          id="shortDescription"
          name="shortDescription"
          rows={existing ? 4 : 2}
          placeholder={existing ? "Added to this concept's notes" : "What is it, in your own words?"}
          className="field py-3"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="fromConcept" className="label">
          Came up while exploring <span className="text-muted">· optional</span>
        </label>
        <ConceptPicker name="fromConceptId" id="fromConcept" placeholder="Search your concepts" excludeId={existing?.id} initial={exploring} />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="sourceUrl" className="label">
          Source link <span className="text-muted">· optional</span>
        </label>
        <input id="sourceUrl" name="sourceUrl" type="url" placeholder="Paste a URL" className="field" />
      </div>

      <div className="flex flex-wrap gap-3 pt-1">
        <button type="submit" className="btn btn-primary min-h-12 flex-[2_1_200px] text-[15px]">
          {existing ? "Add to concept" : "Save concept"}
        </button>
        <button type="submit" name="then" value="another" className="btn btn-secondary min-h-12 flex-[1_1_160px] text-[15px]">
          Save and add another
        </button>
      </div>
    </form>
  );
}
