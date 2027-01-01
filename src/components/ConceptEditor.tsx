"use client";

import { type ReactNode, useEffect, useState } from "react";
import { saveConcept } from "@/app/actions";
import { CoverPicker } from "@/components/CoverPicker";
import { GrowingText } from "@/components/GrowingText";
import { Hero } from "@/components/Hero";
import { TagInput } from "@/components/TagInput";
import { TopicKind } from "@/components/TopicKind";
import { TypeTag } from "@/components/TypeTag";
import type { ConceptStatus } from "@/db/schema";
import type { ConceptEdit } from "@/lib/concepts";
import { useAutoSave } from "@/lib/use-auto-save";

export type Values = { id: string; title: string; shortDescription: string; tags: string[]; status: ConceptStatus; isMaster: boolean; exploreLater: boolean; image: string | null; dots: string | null; cover: string | null };

/** A saved topic's page. What is written straight onto it saves by itself. `images` are those the top can show, and `children` is the rest of the page. */
export function ConceptEditor({ values, images, knownTags, children }: { values: Values; images: string[]; knownTags: string[]; children: ReactNode }) {
  const [title, setTitle] = useState(values.title);
  const [lastTitle, setLastTitle] = useState(values.title);
  const [look, setLook] = useState({ status: values.status, isMaster: values.isMaster }); // the colours of the dots follow these at once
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
    <Hero
      topic={{ ...values, ...look }}
      back="/concepts"
      actions={
        <>
          <span role="status" className={state === "saving" || state === "saved" || state === "failed" ? "pl-4 text-[13px] text-soft" : "sr-only"}>
            {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state === "failed" ? "Not saved." : ""}
          </span>
          {state === "failed" && (
            <button type="button" onClick={() => flush()} className="min-h-11 cursor-pointer px-2 font-semibold text-accent">
              Try again
            </button>
          )}
          <CoverPicker topic={{ ...values, ...look }} images={images} />
        </>
      }
      heading={
        <>
          <TypeTag
            initial={values.status}
            onChange={(status) => {
              setLook((old) => ({ ...old, status }));
              queue({ status });
            }}
          />
          <GrowingText
            label="Title"
            placeholder="Title"
            oneLine
            value={title}
            onChange={(value) => {
              setTitle(value);
              const next = value.trim();
              if (!next) return; // a topic keeps its last name until it has a new one
              setLastTitle(next);
              queue({ title: next });
            }}
            onBlur={() => !title.trim() && setTitle(lastTitle)}
            className="display text-[44px] leading-[48px]"
          />
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {!values.exploreLater && (
          <TopicKind
            compact
            kind={values.isMaster ? "master" : "child"}
            onChange={(kind) => {
              setLook((old) => ({ ...old, isMaster: kind === "master" }));
              queue({ isMaster: kind === "master" });
            }}
          />
        )}
        <GrowingText label="Short note" placeholder="What is it, in your own words?" initial={values.shortDescription} onChange={(value) => queue({ shortDescription: value.trim() })} className="text-lg leading-[27px]" />
        <TagInput bare initial={values.tags} known={knownTags} onChange={(tags) => queue({ tags })} />
      </div>
      {children}
    </Hero>
  );
}
