"use client";

import type { PointerEvent } from "react";
import { fromHsv, type Hsv } from "@/lib/color";

const KNOB = 30;
const RAINBOW = [0, 60, 120, 180, 240, 300, 360].map((h) => fromHsv({ h: h % 360, s: 1, v: 1 })).join(", ");
const between = (value: number) => Math.min(1, Math.max(0, value));

/** Picks any colour: a field for how strong and how bright it is, and a bar for its hue. */
export function ColorPicker({ value, onChange }: { value: Hsv; onChange: (value: Hsv) => void }) {
  const pure = fromHsv({ h: value.h, s: 1, v: 1 });
  return (
    <div className="flex flex-col gap-4.5">
      <Pad
        label="Strength and brightness"
        says={`Strength ${Math.round(value.s * 100)}%, brightness ${Math.round(value.v * 100)}%`}
        now={Math.round(value.v * 100)}
        max={100}
        height={190}
        x={value.s}
        y={1 - value.v}
        knob={fromHsv(value)}
        back={`linear-gradient(to bottom, transparent, #000), linear-gradient(to right, #fff, ${pure})`}
        onMove={(x, y) => onChange({ ...value, s: x, v: 1 - y })}
        onStep={(x, y) => onChange({ ...value, s: between(value.s + x * 0.05), v: between(value.v + y * 0.05) })}
      />
      <Pad label="Hue" says={`${Math.round(value.h)} degrees`} now={Math.round(value.h)} max={360} height={34} x={value.h / 360} knob={pure} back={`linear-gradient(to right, ${RAINBOW})`} onMove={(x) => onChange({ ...value, h: Math.min(359.9, x * 360) })} onStep={(x, y) => onChange({ ...value, h: (value.h + (x || y) * 10 + 360) % 360 })} />
    </div>
  );
}

const STEPS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

/** Something to slide over. Places are parts of its width and height. Without `y` it only goes sideways. */
function Pad({ label, says, now, max, height, x, y, knob, back, onMove, onStep }: { label: string; says: string; now: number; max: number; height: number; x: number; y?: number; knob: string; back: string; onMove: (x: number, y: number) => void; onStep: (x: number, y: number) => void }) {
  function go(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    onMove(between((event.clientX - box.left) / box.width), between((event.clientY - box.top) / box.height));
  }
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuetext={says}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={now}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        go(event);
      }}
      onPointerMove={(event) => event.buttons > 0 && go(event)}
      onKeyDown={(event) => {
        const step = STEPS[event.key];
        if (!step) return;
        event.preventDefault();
        onStep(...step);
      }}
      className="relative cursor-pointer touch-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      style={{ height, borderRadius: y === undefined ? height / 2 : 22, backgroundImage: back }}
    >
      <span aria-hidden="true" className="pointer-events-none absolute rounded-full border-[3px] border-white shadow-[0_1px_5px_rgb(0_0_0/0.6)]" style={{ width: KNOB, height: KNOB, left: `calc(${between(x)} * (100% - ${KNOB}px))`, top: y === undefined ? (height - KNOB) / 2 : between(y) * (height - KNOB), backgroundColor: knob }} />
    </div>
  );
}
