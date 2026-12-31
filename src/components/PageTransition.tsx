import { ViewTransition } from "react";

// How a page moves depends on the link that opened it (its `transitionTypes`). The motion itself is in globals.css.
const TYPES = ["tab-right", "tab-left", "nav-forward", "nav-back"];
const classes = (end: "in" | "out") => ({ default: `page-${end}`, ...Object.fromEntries(TYPES.map((type) => [type, `${type}-${end}`])) });

/** Wrap each page's content in this, so changing pages glides instead of jumping. */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={classes("in")} exit={classes("out")} default="none">
      <div className="min-h-[calc(100dvh-var(--bottom-nav))] bg-bg md:min-h-dvh">{children}</div>
    </ViewTransition>
  );
}
