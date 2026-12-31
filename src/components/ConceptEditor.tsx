"use client";

import { useEffect, useState } from "react";
import { saveConcept } from "@/app/actions";
import { TagInput } from "@/components/TagInput";
import { TopicKind } from "@/components/TopicKind";
import { TypeTag } from "@/components/TypeTag";
import type { ConceptStatus } from "@/db/schema";
import type { ConceptEdit } from "@/lib/concepts";
import { useAutoSave } from "@/lib/use-auto-save";

type Values = { id: string; title: string; shortDescription: string; tags: string[]; status: ConceptStatus; isMaster: boolean; exploreLater: boolean };

/** A saved topic's own fields. Each change saves by itself. */
export function ConceptEditor({ values, knownTags }: { values: Values; knownTags: string[] }) {
  const [title, setTitle] = useState(values.title);
  const [lastTitle, setLastTitle] = useState(values.title);
  const { state, queue, flush } = useAutoSave<Partial<ConceptEdit>>(async (change) => {
    if (!(await saveConcept(values.id, change))) throw new Error("not-found");
  });
  const unsaved = state === "saving" || state === "failed";
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [unsaved]);

  return (
    <div className="flex flex-col gap-5">
      <div className="-mt-17 flex min-h-11 items-center gap-3 self-end text-[13px] text-muted">
        <span role="status">{state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state === "failed" ? "Not saved" : ""}</span>
        {state === "failed" && (
          <button type="button" onClick={() => flush()} className="min-h-11 cursor-pointer font-semibold text-accent">
            Try again
          </button>
        )}
      </div>
      {!values.exploreLater && <TopicKind compact kind={values.isMaster ? "master" : "child"} onChange={(kind) => queue({ isMaster: kind === "master" })} />}
      <TypeTag initial={values.status} onChange={(status) => queue({ status })} />
      <input
        aria-label="Title"
        value={title}
        onChange={(event) => {
          setTitle(event.target.value);
          const next = event.target.value.trim();
          if (!next) return; // a topic keeps its last name until it has a new one
          setLastTitle(next);
          queue({ title: next });
        }}
        onBlur={() => !title.trim() && setTitle(lastTitle)}
        className="field !min-h-14 text-xl font-medium"
      />
      <textarea aria-label="Short note" rows={2} defaultValue={values.shortDescription} placeholder="What is it, in your own words?" onChange={(event) => queue({ shortDescription: event.target.value.trim() })} className="field py-3" />
      <TagInput bare initial={values.tags} known={knownTags} onChange={(tags) => queue({ tags })} />
    </div>
  );
}
