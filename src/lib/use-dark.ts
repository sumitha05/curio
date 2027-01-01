"use client";

import { useSyncExternalStore } from "react";

function listen(changed: () => void) {
  const theme = new MutationObserver(changed);
  theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  const device = matchMedia("(prefers-color-scheme: dark)");
  device.addEventListener("change", changed);
  return () => {
    theme.disconnect();
    device.removeEventListener("change", changed);
  };
}

/** Whether the page is dark now, for colours that CSS can't work out. */
export const useDark = () => useSyncExternalStore(listen, () => getComputedStyle(document.documentElement).colorScheme === "dark", () => true);
