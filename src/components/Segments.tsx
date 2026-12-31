"use client";

import { useState } from "react";

type Option<T> = { value: T; label: string; hint?: string };

/** A row of options where exactly one is on, submitted under `name`. The highlight slides to the chosen one. */
export function Segments<T extends string>({ name, label, bare, options, initial, onChange }: { name: string; label: string; bare?: boolean; options: Option<T>[]; initial: T; onChange?: (value: T) => void }) {
  const [value, setValue] = useState(initial);
  const index = Math.max(0, options.findIndex((option) => option.value === value));
  const columns = options.length === 4 ? 2 : options.length;
  const rows = options.length / columns;
  const part = (count: number) => `calc((100% - ${0.5 + (count - 1) * 0.25}rem) / ${count})`;
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className={bare ? "sr-only" : "label mb-2"}>{label}</legend>
      <div className="relative grid gap-1 rounded-[18px] bg-field p-1" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        <span
          aria-hidden="true"
          className="segment-on absolute top-1 left-1 rounded-[14px] bg-fill"
          style={{ width: part(columns), height: part(rows), translate: `calc(${index % columns} * (100% + 0.25rem)) calc(${Math.floor(index / columns)} * (100% + 0.25rem))` }}
        />
        {options.map((option) => (
          <label
            key={option.value}
            className={`relative flex cursor-pointer flex-col items-center justify-center rounded-[14px] px-1 py-2 text-center text-muted transition-colors duration-300 hover:text-ink has-checked:text-on-fill has-focus-visible:ring-2 has-focus-visible:ring-accent has-focus-visible:ring-offset-2 ${option.hint ? "min-h-14" : "min-h-11"}`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => {
                setValue(option.value);
                onChange?.(option.value);
              }}
              className="sr-only"
            />
            <span className="text-sm font-semibold">{option.label}</span>
            {option.hint && <span className="text-xs">{option.hint}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
