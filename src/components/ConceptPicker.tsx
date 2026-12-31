"use client";

import { useRef, useState } from "react";
import { searchConcepts } from "@/app/actions";
import { TypeBadge } from "@/components/Badges";

export type ConceptMatch = { id: string; title: string; shortDescription?: string; status?: string };

/** A search box over saved concepts. The chosen concept's id is submitted under `name`. */
export function ConceptPicker({
  name,
  id,
  placeholder,
  excludeId,
  initial,
}: {
  name: string;
  id: string;
  placeholder: string;
  excludeId?: string;
  initial?: ConceptMatch | null;
}) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<ConceptMatch[] | null>(null);
  const [picked, setPicked] = useState<ConceptMatch | null>(initial ?? null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  function onChange(value: string) {
    setQuery(value);
    if (timer.current) clearTimeout(timer.current);
    const request = ++latest.current;
    if (value.trim().length < 2) {
      setMatches(null);
      return;
    }
    timer.current = setTimeout(async () => {
      const found = await searchConcepts(value, true);
      if (request === latest.current) setMatches(found.filter((m) => m.id !== excludeId));
    }, 200);
  }

  if (picked) {
    return (
      <div className="flex min-h-12 items-center gap-3 rounded-[14px] bg-field px-4">
        <span className="min-w-0 flex-1 truncate font-medium">{picked.title}</span>
        <button
          type="button"
          onClick={() => {
            setPicked(null);
            setQuery("");
            setMatches(null);
            setTimeout(() => inputRef.current?.focus(), 0);
          }}
          className="min-h-11 cursor-pointer text-muted hover:text-accent"
        >
          Change
        </button>
        <input type="hidden" name={name} value={picked.id} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <input
        ref={inputRef}
        id={id}
        type="search"
        autoComplete="off"
        value={query}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="field"
      />
      {matches && matches.length === 0 && <span className="text-[13px] text-muted">No saved concept matches.</span>}
      {matches && matches.length > 0 && (
        <ul className="overflow-hidden rounded-[14px] bg-field">
          {matches.map((match) => (
            <li key={match.id}>
              <button
                type="button"
                onClick={() => {
                  latest.current++;
                  setPicked(match);
                }}
                className="flex min-h-11 w-full cursor-pointer flex-col justify-center px-4 py-2 text-left hover:bg-chip"
              >
                <span className="flex items-center gap-2 font-medium">
                  {match.title}
                  {match.status && <TypeBadge status={match.status} />}
                </span>
                {match.shortDescription && <span className="truncate text-[13px] text-muted">{match.shortDescription}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
