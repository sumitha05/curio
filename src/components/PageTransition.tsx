import { ViewTransition } from "react";
import { Glide } from "./Glide";

// How a page moves depends on the link that opened it (its `transitionTypes`). The motion itself is in globals.css,
// and for Firefox in Glide.
const TYPES = ["tab-right", "tab-left", "nav-forward", "nav-back"];
const classes = (end: "in" | "out") => ({ default: `page-${end}`, ...Object.fromEntries(TYPES.map((type) => [type, `${type}-${end}`])) });

/** Wrap each page's content in this, so changing pages glides instead of jumping. */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={classes("in")} exit={classes("out")} default="none">
      <Glide className="min-h-[calc(100dvh-var(--bottom-nav))] bg-bg md:min-h-dvh">{children}</Glide>
    </ViewTransition>
  );
}
