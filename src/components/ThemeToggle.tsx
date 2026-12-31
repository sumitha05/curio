"use client";

import { Moon, Sun } from "lucide-react";

function toggle() {
  const root = document.documentElement;
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = theme;
  // A cookie, so the server can send the right colours from the first paint.
  document.cookie = `scheme=${theme}; path=/; max-age=31536000; samesite=lax`;
}

/** Switches between light and dark. CSS moves the switch, so it is right before the page is interactive. */
export function ThemeToggle() {
  return (
    <button type="button" onClick={toggle} aria-label="Switch between light and dark" className="flex min-h-11 w-full cursor-pointer items-center gap-3 text-left">
      <Moon aria-hidden="true" size={20} className="text-accent not-dark:hidden" />
      <Sun aria-hidden="true" size={20} className="text-accent dark:hidden" />
      <span className="flex-1">Dark mode</span>
      <span aria-hidden="true" className="h-7 w-12 rounded-full bg-chip p-1 transition-colors dark:bg-fill">
        <span className="block size-5 rounded-full bg-white transition-transform dark:translate-x-5" />
      </span>
    </button>
  );
}
