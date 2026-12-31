"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { TYPE_LOOKS } from "@/components/Badges";
import type { ConceptStatus } from "@/db/schema";
import { TYPES, type TypedStatus } from "@/lib/types";

/** The topic's type as a tag. Pressing it shows the others to choose from. Submitted under `status`. */
export function TypeTag({ initial = "unverified", onChange }: { initial?: ConceptStatus; onChange?: (value: ConceptStatus) => void }) {
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const chosen = TYPES.find((type) => type.value === value);
  function choose(next: ConceptStatus) {
    setValue(next);
    setOpen(false);
    if (next !== value) onChange?.(next);
  }
  const chip = "flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold";
  return (
    <div role="group" aria-label="Type" className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="status" value={value} />
      {!open ? (
        <button type="button" aria-expanded={false} aria-label={chosen ? `Type: ${chosen.label}. Change` : "Add a type"} onClick={() => setOpen(true)} className={`${chip} ${chosen ? TYPE_LOOKS[chosen.value].look : "border border-dashed border-line text-muted hover:border-accent hover:text-accent"}`}>
          {chosen ? <TypeIcon type={chosen.value} /> : <Plus aria-hidden="true" size={14} />}
          {chosen?.label ?? "Type"}
        </button>
      ) : (
        <>
          {TYPES.map((type) => {
            const { look } = TYPE_LOOKS[type.value];
            return (
              <button key={type.value} type="button" aria-pressed={type.value === value} onClick={() => choose(type.value)} className={`${chip} ${look} ${type.value === value ? "ring-2 ring-ink ring-offset-2 ring-offset-bg" : ""}`}>
                <TypeIcon type={type.value} />
                {type.label}
              </button>
            );
          })}
          <button type="button" onClick={() => (chosen ? choose("unverified") : setOpen(false))} className={`${chip} text-muted hover:text-ink`}>
            <X aria-hidden="true" size={14} />
            {chosen ? "No type" : "Cancel"}
          </button>
        </>
      )}
    </div>
  );
}

function TypeIcon({ type }: { type: TypedStatus }) {
  const { Icon } = TYPE_LOOKS[type];
  return <Icon aria-hidden="true" size={14} />;
}
