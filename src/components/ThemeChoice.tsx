"use client";

import { Segments } from "@/components/Segments";
import { type Scheme, toScheme } from "@/lib/scheme";

const OPTIONS: { value: Scheme; label: string }[] = [
  { value: "auto", label: "Automatic" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function choose(scheme: Scheme) {
  document.documentElement.dataset.theme = scheme;
  // A cookie, so the server can send the right colours from the first paint.
  document.cookie = `scheme=${scheme}; path=/; max-age=31536000; samesite=lax`;
}

/** Light, dark, or whichever the device is set to. */
export function ThemeChoice({ saved }: { saved: Scheme }) {
  // The page may have been loaded before the last change.
  const initial = typeof document === "undefined" ? saved : toScheme(document.documentElement.dataset.theme);
  return <Segments bare name="scheme" label="Appearance" options={OPTIONS} initial={initial} onChange={choose} />;
}
