"use client";

import { X } from "lucide-react";
import { useId, useState } from "react";
import { cleanTags } from "@/lib/tags";

/** Tags as chips, with the ones already in use suggested. Submitted under `tags`, separated by commas. */
export function TagInput({ initial = [], known, bare, onChange }: { initial?: string[]; known: string[]; bare?: boolean; onChange?: (tags: string[]) => void }) {
  const id = useId();
  const [tags, setTags] = useState(initial);
  const [text, setText] = useState("");
  const typed = text.replace(/^#/, "").trim().toLowerCase();
  const suggestions = known.filter((tag) => !tags.includes(tag) && tag.toLowerCase().includes(typed)).slice(0, 6);
  const change = (next: string[]) => {
    setTags(next);
    onChange?.(next);
  };
  const add = (...added: string[]) => {
    change(cleanTags([...tags, ...added], [...tags, ...known]));
    setText("");
  };
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={bare ? "sr-only" : "label"}>
        Tags {!bare && <span className="text-muted">· optional</span>}
      </label>
      <div className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-[14px] bg-field px-2 py-1.5 has-[input:focus]:ring-2 has-[input:focus]:ring-accent">
        {tags.map((tag) => (
          <span key={tag} className="flex min-h-9 items-center rounded-full bg-tint pl-3 text-sm text-ink">
            #{tag}
            <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => change(tags.filter((other) => other !== tag))} className="flex size-9 cursor-pointer items-center justify-center rounded-full text-muted hover:text-accent">
              <X aria-hidden="true" size={14} />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          autoComplete="off"
          placeholder={tags.length === 0 ? "Add tags" : ""}
          onChange={(event) => (event.target.value.includes(",") ? add(...event.target.value.split(",")) : setText(event.target.value))}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault(); // adds the tag, not the whole form
              if (typed) add(text);
            } else if (event.key === "Backspace" && !text && tags.length > 0) change(tags.slice(0, -1));
          }}
          onBlur={() => typed && add(text)}
          className="min-h-9 min-w-24 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-muted"
        />
      </div>
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((tag) => (
            // On mouse down, so leaving the box doesn't add the unfinished word first.
            <button key={tag} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => add(tag)} className="min-h-9 cursor-pointer rounded-full bg-raised px-3 text-sm text-muted hover:bg-chip hover:text-ink">
              #{tag}
            </button>
          ))}
        </div>
      )}
      <input type="hidden" name="tags" value={tags.join(",")} />
    </div>
  );
}
