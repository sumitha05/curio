"use client";

import { type PointerEvent, useEffect, useRef } from "react";
import { type Brain3D, createBrain } from "@/lib/brain-3d";
import { isHex, shine } from "@/lib/color";
import type { Pose } from "@/lib/orbit";

/** The brain at the centre of the Brain page. It turns by itself or by dragging, and tapping one of its dots calls `onTap`.
 * `onTurn` hears of every move, so the topics can turn with it. While `facing` something it holds still.
 * `tint` is a colour someone picked for it, and `night` is a dark page it is on in both themes.
 * It lights up when `landed` changes, which is when something new reaches it.
 * The app shows the same one (mobile/src/components/Brain.tsx). */
export function Brain({ width, height, onTap, onTurn, facing, tint, night, landed = 0, label = "Open a random Master topic" }: { tint?: string | null; night?: string; landed?: number; width: number; height: number; onTap: () => void; onTurn: (pose: Pose) => void; facing: { angle: number } | null; label?: string }) {
  // Turned far enough, the brain is as high as it is wide. It is drawn past its place then, so nothing is cut off.
  const drawn = Math.max(height, Math.ceil(width * 1.02));
  const over = (drawn - height) / 2;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const brainRef = useRef<Brain3D>(null);
  const wakeRef = useRef(() => {});
  const press = useRef<{ x: number; y: number; dragged: boolean } | null>(null);
  const wasDragged = useRef(false);
  const latest = useRef({ onTurn, facing });
  const recolorRef = useRef(() => {});
  const look = useRef({ tint, night });

  useEffect(() => {
    latest.current = { onTurn, facing };
  }, [onTurn, facing]);

  useEffect(() => {
    const gl = canvasRef.current?.getContext("webgl");
    if (!gl) return;
    const brain = createBrain(gl);
    const readColors = () => {
      const style = getComputedStyle(document.documentElement);
      const { tint, night } = look.current;
      const dark = night !== undefined || style.colorScheme === "dark";
      const color = (name: string) => style.getPropertyValue(name).trim();
      const page = night ?? color("--bg");
      if (tint && isHex(tint)) return { page, dots: tint, dark, ...shine(tint, page) };
      return { page, dots: color(dark ? "--on-fill" : "--fill"), glow: night ? "#a3b4ff" : color("--accent"), dark };
    };
    let colors = readColors();
    const moving = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = 0;
    const show = (now: number) => {
      const more = brain.step(last ? now - last : 16, moving && !latest.current.facing);
      last = more ? now : 0;
      brain.draw(colors);
      latest.current.onTurn(brain.pose());
      frame = more ? requestAnimationFrame(show) : 0;
    };
    const wake = () => {
      frame ||= requestAnimationFrame(show);
    };
    wake();
    brainRef.current = brain;
    wakeRef.current = wake;
    const recolor = () => {
      colors = readColors();
      wake();
    };
    recolorRef.current = recolor;
    const theme = new MutationObserver(recolor);
    const device = matchMedia("(prefers-color-scheme: dark)");
    device.addEventListener("change", recolor);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    return () => {
      cancelAnimationFrame(frame);
      theme.disconnect();
      device.removeEventListener("change", recolor);
      brainRef.current = null;
    };
  }, []);

  useEffect(() => {
    look.current = { tint, night };
    recolorRef.current();
  }, [tint, night]);

  useEffect(() => {
    if (!landed) return;
    brainRef.current?.touch(0.5, 0.42);
    wakeRef.current();
  }, [landed]);

  useEffect(() => {
    if (facing) brainRef.current?.face(facing.angle, matchMedia("(prefers-reduced-motion: reduce)").matches);
    wakeRef.current();
  }, [facing]);

  function move(event: PointerEvent<HTMLElement>) {
    const from = press.current;
    if (!from) return;
    const x = event.clientX - from.x;
    const y = event.clientY - from.y;
    if (!from.dragged && Math.hypot(x, y) < 5) return;
    const size = event.currentTarget.getBoundingClientRect().width;
    brainRef.current?.drag(x / size, y / size);
    press.current = { x: event.clientX, y: event.clientY, dragged: true };
  }
  function letGo() {
    wasDragged.current = press.current?.dragged ?? false;
    press.current = null;
    brainRef.current?.release();
  }

  return (
    <div className="relative" style={{ width, height }}>
      {/* Drawn at twice its size, so it stays sharp on dense screens and when zoomed in. */}
      <canvas ref={canvasRef} aria-hidden="true" width={width * 2} height={drawn * 2} className="absolute left-0 max-w-none" style={{ top: -over, width, height: drawn }} />
      <button
        type="button"
        aria-label={label}
        className="absolute inset-0 cursor-grab touch-none rounded-[50%] active:cursor-grabbing"
        onPointerDown={(event) => {
          event.stopPropagation(); // or it would move the map too
          event.currentTarget.setPointerCapture(event.pointerId);
          press.current = { x: event.clientX, y: event.clientY, dragged: false };
          brainRef.current?.hold();
          wakeRef.current();
        }}
        onPointerMove={move}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onClick={(event) => {
          event.stopPropagation();
          const fromKeyboard = event.detail === 0;
          if (wasDragged.current && !fromKeyboard) return;
          const box = event.currentTarget.getBoundingClientRect();
          const [x, y] = fromKeyboard ? [0.5, 0.4] : [(event.clientX - box.left) / box.width, (((event.clientY - box.top) / box.height) * height + over) / drawn];
          const hit = brainRef.current?.touch(x, y);
          wakeRef.current();
          if (hit || fromKeyboard) onTap();
        }}
      />
    </div>
  );
}
