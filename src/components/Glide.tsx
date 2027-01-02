"use client";

import { type ReactNode, useLayoutEffect, useRef } from "react";

// Firefox draws black frames while it runs the browser's own page transitions (see PageTransition). There they are turned
// off, and the pages themselves move instead: a still copy of the old page leaves while the new one comes in.
const firefox = typeof navigator !== "undefined" && navigator.userAgent.includes("Firefox/");

type Move = "tab-right" | "tab-left" | "nav-forward" | "nav-back";
let next: Move | null = null; // what the pressed link asked for
let leaving = false; // a page was just taken away, and the next one has to come in

if (firefox) {
  delete (Document.prototype as Partial<Document>).startViewTransition;
  // The browser's own back and forward buttons change the page at once. Ours also goes back through them, but glides.
  addEventListener("popstate", () => {
    if (next !== "nav-back") next = null;
  });
  addEventListener("click", (event) => (next = event.target instanceof Element && event.target.closest("a, button") ? "nav-forward" : null), true);
}

/** Tells Firefox how the next page moves. Links that open something need not say it. */
export const moveNext = (move: string) => {
  next = move as Move;
};

const TIMING = { duration: 600, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "backwards" } as const;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const wide = () => matchMedia("(width >= 48rem)").matches;
const back = (move: Move) => move === "tab-left" || move === "nav-back";

/** A picture of the old page, made of the page itself, where it was on the screen. */
function copyOf(page: HTMLElement) {
  const { top, left, width } = page.getBoundingClientRect();
  const copy = page.cloneNode(true) as HTMLElement;
  const drawn = page.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((canvas, i) => {
    if (drawn[i].width && drawn[i].height) canvas.getContext("2d")?.drawImage(drawn[i], 0, 0);
  });
  const typed = page.querySelectorAll("textarea");
  copy.querySelectorAll("textarea").forEach((field, i) => (field.value = typed[i].value));
  copy.querySelectorAll("img").forEach((image) => (image.loading = "eager"));
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.classList.add("leaving-page");
  Object.assign(copy.style, { position: "fixed", top: `${top}px`, left: `${left}px`, width: `${width}px` });
  return copy;
}

function leave(page: HTMLElement, move: Move) {
  const copy = copyOf(page);
  page.parentElement?.append(copy);
  const animation = move.startsWith("tab") && wide() ? copy.animate({ translate: ["0 0", `0 ${back(move) ? 100 : -100}vh`] }, { ...TIMING, fill: "both" }) : copy.animate({ opacity: [1, 0] }, { duration: 180, fill: "both" });
  animation.onfinish = animation.oncancel = () => copy.remove();
}

function enter(page: HTMLElement, move: Move) {
  const sign = back(move) ? "-" : "";
  if (move.startsWith("tab") && wide()) {
    // Only the part that will be on screen: the rest of a long page would cover the one that is leaving.
    const clipPath = "inset(0 0 calc(100% - 100vh) 0)";
    page.animate({ translate: [`0 ${sign}100vh`, "0 0"], clipPath: [clipPath, clipPath] }, TIMING);
  } else page.animate({ translate: [`${sign}70px 0`, "0 0"] }, { ...TIMING, duration: 450 });
}

export function Glide({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const page = ref.current;
    if (!firefox || !page) return;
    if (leaving && next) enter(page, next);
    leaving = false;
    next = null;
    return () => {
      if (!next || still()) return;
      leaving = true;
      leave(page, next);
    };
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
