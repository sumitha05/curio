"use client";

import { memo, useEffect, useRef } from "react";
import { type Form, halftone } from "@/lib/halftone";

// Every picture is drawn again when the colours of the page change.
const pictures = new Set<() => void>();
let watching = false;
function watchTheme() {
  if (watching) return;
  watching = true;
  const redraw = () => pictures.forEach((draw) => draw());
  new MutationObserver(redraw).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", redraw);
}

/** A picture made of dots, in the text colour, filling the box it is in. The same words always give the same one.
 * With `vanish` the dots fade away towards the bottom. It is only drawn once it comes near the screen. */
export const DotArt = memo(function DotArt({ words, form, gap = 9, vanish, className = "" }: { words: string; form?: Form; gap?: number; vanish?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let near = false;
    const draw = () => {
      const { clientWidth: width, clientHeight: height } = canvas;
      const context = canvas.getContext("2d");
      if (!near || !width || !height || !context) return;
      const dense = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(width * dense);
      canvas.height = Math.round(height * dense);
      context.scale(dense, dense);
      context.fillStyle = getComputedStyle(canvas).color;
      const { strong, faint } = halftone(words, width, height, gap, form);
      context.globalAlpha = 0.4;
      context.fill(new Path2D(faint));
      context.globalAlpha = 0.9;
      context.fill(new Path2D(strong));
    };
    const arrives = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || near) return;
        near = true;
        draw();
      },
      { rootMargin: "300px" },
    );
    const resized = new ResizeObserver(draw);
    watchTheme();
    pictures.add(draw);
    arrives.observe(canvas);
    resized.observe(canvas);
    return () => {
      pictures.delete(draw);
      arrives.disconnect();
      resized.disconnect();
    };
  }, [words, form, gap]);
  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 size-full ${vanish ? "[mask-image:linear-gradient(to_bottom,black_30%,transparent)]" : ""} ${className}`} />;
});
