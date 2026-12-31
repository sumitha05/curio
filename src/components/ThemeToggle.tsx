"use client";

import { Moon, Sun } from "lucide-react";

function toggle() {
  const root = document.documentElement;
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = theme;
  // A cookie, so the server can send the right colours from the first paint.
  document.cookie = `scheme=${theme}; path=/; max-age=31536000; samesite=lax`;
}

/** Switches between light and dark. CSS picks the label, so it is right before the page is interactive. */
export function ThemeToggle({ className = "", labelled }: { className?: string; labelled?: boolean }) {
  return (
    <button type="button" onClick={toggle} aria-label="Switch between light and dark" className={`cursor-pointer items-center gap-3 text-accent ${className}`}>
      <Moon aria-hidden="true" size={20} className="dark:hidden" />
      <Sun aria-hidden="true" size={20} className="not-dark:hidden" />
      {labelled && (
        <>
          <span className="dark:hidden">Dark mode</span>
          <span className="not-dark:hidden">Light mode</span>
        </>
      )}
    </button>
  );
}
