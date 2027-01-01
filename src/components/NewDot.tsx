"use client";

import { useEffect, useRef } from "react";

const TAIL = 9;
const LAG = 0.045; // how far each dot of the tail is behind the one before
const WAIT = 350; // for the form to slide away first
const FLIGHT = 950;

/** What was just saved, as a dot that flies into the brain with a tail of smaller dots. It comes from the lower right, where the + button is on a phone. */
export function NewDot({ onLand }: { onLand: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const landing = useRef(onLand);
  useEffect(() => {
    landing.current = onLand;
  }, [onLand]);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const timer = setTimeout(() => landing.current(), 0);
      return () => clearTimeout(timer);
    }
    const dots = [...box.children] as HTMLElement[];
    const { clientWidth: width, clientHeight: height } = box;
    const from = { x: width - 50, y: height };
    const to = { x: width / 2, y: height / 2 };
    const side = { x: from.x + 10, y: to.y - 40 }; // it first rises beside the brain, then turns into it
    let start = 0;
    let frame = requestAnimationFrame(function fly(now) {
      start ||= now + WAIT;
      const part = Math.min(1, Math.max(0, (now - start) / FLIGHT));
      const along = part < 0.5 ? 4 * part ** 3 : 1 - (2 - 2 * part) ** 3 / 2;
      dots.forEach((dot, place) => {
        const t = Math.min(1, Math.max(0, along * (1 + TAIL * LAG) - place * LAG));
        const back = 1 - t;
        const at = (axis: "x" | "y") => back * back * from[axis] + 2 * back * t * side[axis] + t * t * to[axis];
        dot.style.opacity = String(t <= 0 || t >= 1 ? 0 : (1 - place / TAIL) * Math.min(1, t * 8));
        dot.style.transform = `translate(${at("x")}px, ${at("y")}px) translate(-50%, -50%) scale(${1 - t * 0.55})`;
      });
      if (part < 1) frame = requestAnimationFrame(fly);
      else landing.current();
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[200]">
      {Array.from({ length: TAIL }, (_, i) => (
        <span key={i} className={`absolute top-0 left-0 rounded-full bg-accent opacity-0 ${i === 0 ? "shadow-[0_0_18px_4px_color-mix(in_srgb,var(--accent)_60%,transparent)]" : ""}`} style={{ width: 20 - i * 1.8, height: 20 - i * 1.8 }} />
      ))}
    </div>
  );
}
