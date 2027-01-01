"use client";

import { useLayoutEffect, useRef, useState } from "react";

/** Text that is written straight onto the page, in a field as high as what is in it. Give it a `value`, or an `initial` one that it keeps by itself. */
export function GrowingText({ label, placeholder, value, initial = "", oneLine, className = "", onChange, onBlur }: { label: string; placeholder: string; value?: string; initial?: string; oneLine?: boolean; className?: string; onChange: (value: string) => void; onBlur?: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [own, setOwn] = useState(initial);
  const text = value ?? own;
  useLayoutEffect(() => {
    const field = ref.current;
    if (!field) return;
    const fit = () => {
      field.style.height = "auto";
      field.style.height = `${field.scrollHeight}px`;
    };
    fit();
    let width = field.clientWidth;
    const resized = new ResizeObserver(() => {
      if (field.clientWidth === width) return;
      width = field.clientWidth;
      fit();
    });
    resized.observe(field);
    document.fonts.ready.then(fit);
    return () => resized.disconnect();
  }, [text]);
  return (
    <textarea
      ref={ref}
      rows={1}
      aria-label={label}
      placeholder={placeholder}
      value={text}
      onChange={(event) => {
        const next = oneLine ? event.target.value.replace(/\n/g, " ") : event.target.value;
        setOwn(next);
        onChange(next);
      }}
      onKeyDown={(event) => {
        if (oneLine && event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
      onBlur={onBlur}
      className={`plain ${className}`}
    />
  );
}
