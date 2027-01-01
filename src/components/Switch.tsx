"use client";

/** Turns something on or off. */
export function Switch({ label, on, disabled, onChange }: { label: string; on: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={`relative h-8 w-13 flex-none cursor-pointer rounded-full transition-colors duration-300 ${on ? "bg-fill" : "bg-chip"}`}>
      <span aria-hidden="true" className={`absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform duration-300 ease-(--ios) ${on ? "translate-x-5" : ""}`} />
    </button>
  );
}
