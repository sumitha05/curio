"use client";

import { ArrowDown, Plus, Rabbit } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, type PointerEvent, type ReactNode, type SubmitEvent, useEffect, useRef, useState } from "react";
import { type Brain3D, createBrain } from "@/lib/brain-3d";
import { createField } from "@/lib/dot-field";
import { nodeWidth } from "@/lib/graph";
import { adrift, brainSurface, clarity, facing, lineBetween, lineLayer, type Place, project, REST, topicLayer } from "@/lib/orbit";
import styles from "@/app/landing.module.css";

// The landing page's first part: one brain that stays on screen while the page scrolls, and fills up as its story is told.
// Everything is drawn in the brain's own units, where it is 270 wide, then moved and made bigger as one.

type Topic = { id: string; title: string; kind: "master" | "child" | "hole"; from?: string; at: Place; scene: number; wait: number };
// `wait` is how long after its scene starts a topic appears, in milliseconds.
const TOPICS: Topic[] = [
  { id: "octopus", title: "Octopus minds", kind: "master", at: { x: 185, y: -80, z: 120 }, scene: 1, wait: 0 },
  { id: "mind", title: "What is a mind?", kind: "child", from: "octopus", at: { x: 215, y: 40, z: 60 }, scene: 2, wait: 0 },
  { id: "plants", title: "Can plants remember?", kind: "child", from: "mind", at: { x: 110, y: 150, z: 150 }, scene: 2, wait: 450 },
  { id: "fungi", title: "Mycelium networks", kind: "child", from: "plants", at: { x: -125, y: 158, z: 60 }, scene: 2, wait: 900 },
  { id: "voynich", title: "The Voynich manuscript", kind: "hole", at: { x: 10, y: -185, z: 110 }, scene: 3, wait: 0 },
  { id: "tickle", title: "Why you can’t tickle yourself", kind: "hole", at: { x: -95, y: 62, z: 185 }, scene: 3, wait: 250 },
  { id: "honey", title: "Honey never goes bad", kind: "master", at: { x: 130, y: -135, z: -170 }, scene: 4, wait: 0 },
  { id: "holes", title: "Black holes", kind: "master", at: { x: -195, y: -75, z: 60 }, scene: 4, wait: 150 },
  { id: "time", title: "Why time slows down", kind: "child", from: "holes", at: { x: -190, y: 30, z: -130 }, scene: 4, wait: 500 },
  { id: "stars", title: "Sailing by the stars", kind: "child", from: "holes", at: { x: -100, y: -165, z: -120 }, scene: 4, wait: 650 },
];
// Where a visitor's own topics go, in turn.
const SPOTS: Place[] = [{ x: 205, y: -15, z: 110 }, { x: -60, y: -115, z: 210 }, { x: 60, y: 120, z: -215 }, { x: -210, y: 110, z: -60 }, { x: 190, y: 105, z: -120 }];
const REACH = 260;
const SIZE = { width: 270, height: 276 };
const COLORS = { page: "#0f1428", dots: "#ffffff", glow: "#a3b4ff", dark: true };
// How many screens have been scrolled when each scene starts. The last one is for trying it.
const SCENES = [0, 0.55, 1.45, 2.35, 3.25];
// Which way the brain turns for each. On a phone the trail comes to the front, where there is room for it.
const TURNS = { desk: [0, 0.35, -0.25, 0.1, 0], phone: [0, -0.75, -0.65, -0.3, -0.5] };

const part = (value: number, from: number, to: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const GLIDE = 110; // milliseconds the page's movement is smoothed over, so the steps of a mouse wheel don't show
/** Of several parts of the page, the one nearest to the middle of the screen. */
const reading = (parts: HTMLElement[], high: number) =>
  parts.map((part) => ({ part, box: part.getBoundingClientRect() })).sort((a, b) => off(a.box, high) - off(b.box, high))[0].part;
const off = (box: DOMRect, high: number) => Math.max(box.top - high / 2, high / 2 - box.bottom, 0);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function BrainStory({ start, signedIn }: { start: ReactNode; signedIn: boolean }) {
  const story = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const brain = useRef<Brain3D | null>(null);
  const parts = useRef(new Map<string, HTMLElement>());
  const backdrop = useRef<HTMLCanvasElement>(null);
  const waves = useRef<ReturnType<typeof createField> | null>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const [scene, setScene] = useState(0);
  const [mine, setMine] = useState<Topic[]>([]);
  const topics = [...TOPICS, ...mine];
  const lines = topics.filter((t) => t.kind !== "hole").map((t) => ({ id: t.id, scene: t.scene, wait: t.wait, from: t.from ? topics.find((o) => o.id === t.from)!.at : brainSurface(t.at), to: t.at }));
  const drawn = useRef({ topics, lines });
  useEffect(() => {
    drawn.current = { topics, lines };
  });

  useEffect(() => {
    const gl = canvas.current?.getContext("webgl");
    const place = story.current;
    if (!place) return;
    const stage = place.querySelector<HTMLElement>(`.${styles.stage}`)!;
    const made = gl ? createBrain(gl) : null; // without it, the story is still told
    brain.current = made;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const says = [...place.querySelectorAll<HTMLElement>("[data-says]")];
    const behind = backdrop.current!.getContext("webgl", { alpha: false, antialias: false });
    const dots = behind ? createField(behind) : null;
    waves.current = dots;
    const pointer = { x: 0, y: 0, near: 0 };
    let mouse: { x: number; y: number } | null = null;
    let inView = true;
    const readable = [...document.querySelectorAll<HTMLElement>("[data-calm]")]; // further down the page
    let frame = 0;
    let last = 0;
    let now = -1;
    let s = 0; // how many screens have been scrolled, smoothed
    if (!still) {
      made?.face(-1.3, true);
      made?.face(TURNS.desk[0], false, 420);
    }
    const show = (time: number) => {
      frame = requestAnimationFrame(show);
      const wide = innerWidth;
      const high = stage.clientHeight;
      const passed = last ? time - last : 16;
      const scrolled = -place.getBoundingClientRect().top / high;
      s = still || !inView || !last ? scrolled : s + (scrolled - s) * (1 - Math.exp(-Math.min(64, passed) / GLIDE));
      const next = SCENES.findLastIndex((from) => s >= from);
      if (next !== now && next >= 0) {
        if (next > 0 || now > 0) made?.face(TURNS[wide >= 900 ? "desk" : "phone"][next], still, 380);
        now = next;
        setScene(next);
        if (!still) dots?.ripple();
      }
      last = time;

      // From the poster to beside the words, then to the middle to be tried.
      const desk = wide >= 900;
      const told = part(s, 0.05, 0.6);
      const tried = part(s, 2.95, 3.4);
      const poster = (desk ? Math.min(wide * 0.5, high * 0.64) : Math.min(wide * 0.94, high * 0.46)) / 270;
      const beside = desk ? Math.min((wide * 0.56) / 560, (high * 0.84) / 480) : Math.min(wide / 590, (high * 0.54) / 480);
      const trying = desk ? Math.min((wide * 0.7) / 560, (high * 0.6) / 480) : beside;
      const zoom = mix(mix(poster, beside, told), trying, tried);
      const x = desk ? wide * mix(mix(0.5, 0.68, told), 0.5, tried) : wide / 2;
      const y = high * (desk ? mix(mix(0.525, 0.52, told), 0.36, tried) : mix(mix(0.5, 0.36, told), 0.36, tried));

      // The background goes on behind the rest of the page.
      if (dots) {
        const follow = 1 - Math.exp(-Math.min(64, passed) / 120);
        if (mouse && pointer.near < 0.01) Object.assign(pointer, mouse);
        if (mouse) [pointer.x, pointer.y] = [mix(pointer.x, mouse.x, follow), mix(pointer.y, mouse.y, follow)];
        pointer.near = mix(pointer.near, mouse ? 1 : 0, follow);
        if (!still) dots.step(passed);
        // Once the brain scrolls away, so does its light.
        const left = Math.max(0, s - (place.offsetHeight / high - 1)) * high;
        dots.draw({ x, y: y - left, reach: zoom * 200, scrolled: Math.max(0, s) * high * 0.18, pointer, words: (left > 0 ? reading(readable, high) : says[Math.max(0, now)]).getBoundingClientRect() });
      }
      if (!inView) return;
      made?.step(passed, !still);
      made?.draw(COLORS);
      canvas.current!.dataset.on = "true";
      world.current!.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
      if (words.current) {
        words.current.style.opacity = String(1 - part(s, 0.1, 0.5));
        words.current.style.setProperty("--apart", `${s * -34}vh`);
      }

      // The words of each scene come and go with the scrolling.
      says.forEach((element) => {
        const n = Number(element.dataset.says);
        const from = SCENES[n];
        const until = SCENES[n + 1] ?? 100;
        const come = n === 0 ? 1 : part(s, from - 0.02, from + 0.26);
        const go = part(s, until - 0.3, until - 0.04);
        element.style.opacity = String(come * (1 - go));
        element.style.visibility = come * (1 - go) > 0.01 ? "visible" : "hidden";
        element.style.setProperty("--shift", still ? "0px" : `${(1 - come) * 56 - go * 56}px`);
      });

      const pose = made?.pose() ?? REST;
      for (const topic of drawn.current.topics) {
        const element = parts.current.get(topic.id);
        if (!element) continue;
        const at = project(topic.kind === "hole" ? adrift(topic.at, pose) : topic.at, pose);
        // On a phone nothing goes past the edge of the screen.
        const room = desk ? Infinity : (wide / 2 - 8) / zoom - (parseFloat(element.style.width) / 2) * at.scale;
        const across = Math.min(room, Math.max(-room, at.x));
        element.style.transform = `translate(${across}px, ${at.y}px) translate(-50%, -50%) scale(${at.scale})`;
        element.style.zIndex = String(topicLayer(at.depth, REACH));
        element.style.opacity = String(clarity(at.depth, REACH));
      }
      for (const line of drawn.current.lines) {
        const element = parts.current.get(`line-${line.id}`);
        if (!element) continue;
        const at = lineBetween(line.from, line.to, pose);
        element.style.transform = `translate(${at.x}px, ${at.y}px) rotate(${at.angle}rad) scaleX(${at.length / 100})`;
        element.style.zIndex = String(lineLayer(at.depth));
      }
    };
    // The brain rests once it has been scrolled past.
    const seen = new IntersectionObserver(([{ isIntersecting }]) => {
      inView = isIntersecting;
    });
    seen.observe(place);
    const follow = (event: globalThis.PointerEvent) => {
      mouse = event.pointerType === "mouse" ? { x: event.clientX, y: event.clientY } : null;
    };
    const leave = () => {
      mouse = null;
    };
    addEventListener("pointermove", follow, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    frame = requestAnimationFrame(show);
    return () => {
      seen.disconnect();
      removeEventListener("pointermove", follow);
      document.documentElement.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(frame);
      brain.current = null;
    };
  }, []);

  const keep = (id: string) => (element: HTMLElement | null) => {
    if (element) parts.current.set(id, element);
    else parts.current.delete(id);
  };
  function move(event: PointerEvent<HTMLElement>) {
    if (!press.current) return;
    const size = event.currentTarget.getBoundingClientRect().width;
    // A finger moving up or down scrolls the page, so it only turns the brain sideways.
    brain.current?.drag((event.clientX - press.current.x) / size, event.pointerType === "mouse" ? (event.clientY - press.current.y) / size : 0);
    press.current = { x: event.clientX, y: event.clientY };
  }
  function letGo() {
    press.current = null;
    brain.current?.release();
  }
  function add(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("thought") as HTMLInputElement;
    const title = field.value.trim();
    if (!title) return field.focus();
    const at = SPOTS[mine.length % SPOTS.length];
    // A sixth one takes the place of the first.
    setMine((old) => [...old.slice(-(SPOTS.length - 1)), { id: `mine-${Date.now()}`, title, kind: "master", at, scene: 4, wait: 0 }]);
    field.value = "";
    brain.current?.face(facing(at) + 0.55, matchMedia("(prefers-reduced-motion: reduce)").matches, 300);
    setTimeout(() => {
      brain.current?.touch(0.62, 0.42);
      waves.current?.ripple();
    }, 700);
  }

  return (
    <section ref={story} className={styles.story}>
      <canvas ref={backdrop} aria-hidden="true" className={styles.backdrop} />
      <div className={styles.stage}>
        <h1 ref={words} className={styles.words} aria-label="Your curiosity has a shape">
          <span aria-hidden="true" className={styles.behind}><span>Your </span><span>curiosity</span></span>
          <span aria-hidden="true" className={styles.front}>has a shape</span>
        </h1>

        <div ref={world} className={styles.world}>
          {lines.map((line) => (
            <div key={line.id} ref={keep(`line-${line.id}`)} className={styles.line}>
              <span data-on={scene >= line.scene} style={{ "--wait": `${line.wait}ms` } as CSSProperties} />
            </div>
          ))}
          <canvas ref={canvas} aria-hidden="true" width={SIZE.width * 4} height={SIZE.height * 4} className={styles.brain} style={{ ...SIZE, left: -SIZE.width / 2, top: -SIZE.height / 2 }} />
          {topics.map(({ id, title, kind, scene: from, wait }) => (
            <div key={id} ref={keep(id)} aria-hidden={scene < from} className={styles.topic} style={{ width: Math.min(270, nodeWidth({ title, status: "", exploreLater: kind === "hole" }) + (kind === "master" ? 18 : 0)) }}>
              <span data-kind={kind} data-mine={id.startsWith("mine")} data-on={scene >= from} style={{ "--wait": `${wait + (kind === "hole" ? 0 : 250)}ms` } as CSSProperties}>
                {kind === "hole" && <Rabbit aria-hidden="true" size={15} />}
                <span>{title}</span>
              </span>
            </div>
          ))}
          <div
            className={styles.grip}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              press.current = { x: event.clientX, y: event.clientY };
              brain.current?.hold();
            }}
            onPointerMove={move}
            onPointerUp={letGo}
            onPointerCancel={letGo}
            onClick={(event) => {
              const box = event.currentTarget.getBoundingClientRect();
              brain.current?.touch((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
            }}
          />
        </div>

        <div data-says={0} className={styles.begin} inert={scene !== 0}>
          <p>Curio keeps the things you wonder about, and shows you how they connect.</p>
          <div>{start}</div>
          <ArrowDown aria-hidden="true" size={22} className={styles.down} />
        </div>

        <div data-says={1} className={styles.caption}>
          <h2>It starts with one thought</h2>
          <p>Say it, type it or take a photo. It’s in your brain before you forget it.</p>
        </div>
        <div data-says={2} className={styles.caption}>
          <h2>One thing leads to another</h2>
          <p>An octopus gets you to minds, minds get you to plants. Curio keeps the whole trail, not only where you ended up.</p>
        </div>
        <div data-says={3} className={styles.caption}>
          <h2>Too deep for tonight?</h2>
          <p>Leave it in your Rabbit Holes. They float around until you’re ready to fall in.</p>
        </div>

        <div data-says={4} className={styles.try} inert={scene !== 4}>
          <h2>What are you curious about?</h2>
          <form onSubmit={add}>
            <input name="thought" maxLength={28} autoComplete="off" enterKeyHint="go" aria-label="Something you’re curious about" placeholder="Why do cats purr?" />
            <button type="submit">
              <Plus aria-hidden="true" size={20} />
              Add it
            </button>
          </form>
          <p aria-live="polite">
            {mine.length === 0 ? (
              "Try it. Nothing you type here leaves this page."
            ) : (
              <>
                {mine.length === 1 ? "There it is. " : `${mine.length} thoughts already. `}
                <Link href={signedIn ? "/universe" : "/welcome"}>{signedIn ? "Open your brain" : "Start a brain that remembers"}</Link>
              </>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
