"use client";

import { Feather, type LucideIcon, Maximize, Minus, Plus, Rabbit, Users, X } from "lucide-react";
import Link from "next/link";
import { type PointerEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { clearSamples, keepSamples, startConcept } from "@/app/actions";
import { Avatar, type Shown } from "@/components/Avatar";
import { Badges } from "@/components/Badges";
import { NewDot } from "@/components/NewDot";
import { RecapBanner, type RecapNews } from "@/components/RecapBanner";
import { findable } from "@/lib/tags";
import { Brain } from "@/components/Brain";
import { BRAIN, layoutGraph, NODE_HEIGHT, nodeWidth, randomTopic } from "@/lib/graph";
import { mainTopics, withChosen } from "@/lib/in-view";
import { adrift, BRAIN_LAYER, brainSurface, clarity, facing, lineBetween, lineLayer, type Place, type Pose, project, reachOf, REST, REST_TILT, topicLayer } from "@/lib/orbit";

export type GraphConcept = { id: string; title: string; shortDescription: string; isMaster: boolean; exploreLater: boolean; status: string; tags: string[]; images: string[]; isSample: boolean };
export type GraphRelationship = { id: string; source: string; target: string; type: string; explanation: string };

type Camera = { x: number; y: number; zoom: number }; // x and y: how far the brain is from the middle of the area
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 2.5;
const LINE = 100; // each line is drawn this long, then stretched

/** A brain someone follows, with how many topics are new in it. */
export type Planet = Shown & { name: string; fresh: number };
const NOBODY: Planet[] = [];
const ORBIT = 196; // how far out the brains someone follows circle
const MOST_PLANETS = 8;
const PLANET = 38;

/** Evenly around the brain on a slanted path, so they pass in front of it and behind it as it turns. */
const pathOf = (i: number, count: number): Place => {
  const angle = (i / count) * Math.PI * 2 + 0.5;
  return { x: Math.cos(angle) * ORBIT, y: Math.cos(angle) * 46 - 30, z: Math.sin(angle) * ORBIT };
};

type Props = {
  concepts: GraphConcept[];
  relationships: GraphRelationship[];
  tint?: string | null; // the colour of the brain
  orbit?: Planet[]; // brains that circle it like small planets
  news?: RecapNews | null; // a recap to tell about
  added?: string | null; // what was just saved: its dot flies into the brain, and then it opens
  visiting?: string; // whose brain this is, by their handle, when it is someone else's
};

/** A brain with its topics around it, to move, zoom and turn. */
export function GraphView({ concepts, relationships, tint, orbit = NOBODY, news, added, visiting }: Props) {
  const [selection, setSelection] = useState<{ id: string } | null>(null); // a new object each time, so choosing it again brings it back to the front
  const [query, setQuery] = useState("");
  const areaRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const selectedId = selection?.id ?? null;

  const byId = useMemo(() => new Map(concepts.map((c) => [c.id, c])), [concepts]);
  const { all, reach, main } = useMemo(() => {
    const places = layoutGraph(concepts, relationships);
    const connected = new Set(relationships.flatMap((r) => [r.source, r.target]));
    const all = concepts.map((c) => ({ ...c, ...places.get(c.id)!, width: nodeWidth(c), height: NODE_HEIGHT, connected: c.isMaster || connected.has(c.id) }));
    const main = mainTopics(concepts, relationships);
    return { all, main, reach: reachOf(main ? all.filter((c) => main.has(c.id)) : all, BRAIN) };
  }, [concepts, relationships]);
  const planets = useMemo(() => orbit.slice(0, MOST_PLANETS).map((person, i, all) => ({ person, at: pathOf(i, all.length) })), [orbit]);
  const { topics, lines } = useMemo(() => {
    const shown = withChosen(main, selectedId, all, relationships);
    const topics = all.filter((c) => !shown || shown.has(c.id));
    const places = new Map(topics.map((t) => [t.id, t]));
    const lines = [
      ...topics.filter((t) => t.isMaster).map((t) => ({ id: `brain-${t.id}`, ends: [t.id], from: brainSurface(t), to: t, type: "" })),
      ...relationships.flatMap((r) => {
        const from = places.get(r.source);
        const to = places.get(r.target);
        return from && to && from !== to ? [{ id: r.id, ends: [r.source, r.target], from, to, type: r.type.toLowerCase() }] : [];
      }),
    ];
    return { topics, lines };
  }, [all, main, relationships, selectedId]);

  // Everything turns with the brain. This runs for every frame, so it changes the page directly.
  const parts = useRef(new Map<string, HTMLElement>()); // by their `data-part`
  const pose = useRef<Pose>(REST);
  const place = useCallback(
    (next: Pose) => {
      pose.current = next;
      for (const topic of topics) {
        const element = parts.current.get(`topic-${topic.id}`);
        if (!element) continue;
        const { x, y, depth, scale } = project(topic.exploreLater ? adrift(topic, next) : topic, next);
        const active = topic.id === selectedId;
        element.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
        element.style.zIndex = String(active ? 99 : topicLayer(depth, reach.across));
        (element.firstElementChild as HTMLElement).style.opacity = String(active ? 1 : clarity(depth, reach.across));
      }
      for (const { person, at } of planets) {
        const element = parts.current.get(`planet-${person.handle}`);
        if (!element) continue;
        const { x, y, depth, scale } = project(at, next);
        element.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
        element.style.zIndex = String(topicLayer(depth, ORBIT));
        element.style.opacity = String(clarity(depth, ORBIT));
      }
      for (const line of lines) {
        const element = parts.current.get(`line-${line.id}`);
        if (!element) continue;
        const { x, y, length, angle, depth } = lineBetween(line.from, line.to, next);
        element.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${angle}rad) scaleX(${length / LINE})`;
        element.style.zIndex = String(lineLayer(depth));
        element.style.opacity = String(clarity(depth, reach.across));
        const label = parts.current.get(`label-${line.id}`);
        if (label) label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      }
    },
    [topics, lines, planets, reach, selectedId],
  );
  useLayoutEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    parts.current = new Map([...world.querySelectorAll<HTMLElement>("[data-part]")].map((element) => [element.dataset.part!, element]));
    place(pose.current);
    world.style.visibility = "visible";
  }, [place]);

  // Moving around the map.
  const camera = useRef<Camera>({ x: 0, y: 0, zoom: 1 });
  const flight = useRef(0);
  const look = useCallback((next: Camera) => {
    camera.current = next;
    if (worldRef.current) worldRef.current.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.zoom})`;
  }, []);
  const flyTo = useCallback(
    (to: Camera) => {
      cancelAnimationFrame(flight.current);
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return look(to);
      const from = camera.current;
      const start = performance.now();
      const step = (now: number) => {
        const part = 1 - (1 - Math.min(1, Math.max(0, (now - start) / 500))) ** 4;
        look({ x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part, zoom: from.zoom + (to.zoom - from.zoom) * part });
        if (part < 1) flight.current = requestAnimationFrame(step);
      };
      flight.current = requestAnimationFrame(step);
    },
    [look],
  );
  /** Everything in view with the brain in the middle, without shrinking it until it can't be read. */
  const fitted = useCallback((): Camera => {
    const { clientWidth = 0, clientHeight = 0 } = areaRef.current ?? {};
    return { x: 0, y: 0, zoom: Math.min(1.1, Math.max(0.65, Math.min(clientWidth / (reach.across * 2 + 40), clientHeight / (reach.up * 2 + 40)))) };
  }, [reach]);
  useLayoutEffect(() => {
    look(fitted());
    return () => cancelAnimationFrame(flight.current);
  }, [look, fitted]);

  // A chosen topic comes to the front. On a phone, where the details take up half the screen, it also moves to the middle.
  const chosen = useMemo(() => {
    const topic = selection && topics.find((t) => t.id === selection.id);
    return topic ? { topic, angle: facing(topic) } : null;
  }, [selection, topics]);
  const opened = useRef(false);
  useEffect(() => {
    if (!chosen && !opened.current) return;
    opened.current = true;
    const timer = setTimeout(() => {
      const all = fitted();
      const zoom = Math.max(0.9, all.zoom);
      flyTo(chosen && window.innerWidth < 768 ? { x: 0, y: -project(chosen.topic, { turn: chosen.angle, tilt: REST_TILT }).y * zoom - (panelRef.current?.offsetHeight ?? 0) / 2, zoom } : all);
    }, 60); // once the details have changed the map's size
    return () => clearTimeout(timer);
  }, [chosen, fitted, flyTo]);

  const zoomBy = useCallback(
    (by: number, clientX: number, clientY: number) => {
      const area = areaRef.current?.getBoundingClientRect();
      if (!area) return;
      cancelAnimationFrame(flight.current);
      const { x, y, zoom } = camera.current;
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * by));
      // The point under the pointer stays where it is.
      const px = clientX - area.left - area.width / 2;
      const py = clientY - area.top - area.height / 2;
      look({ x: px - ((px - x) * next) / zoom, y: py - ((py - y) * next) / zoom, zoom: next });
    },
    [look],
  );
  useEffect(() => {
    const area = areaRef.current;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomBy(Math.exp(-event.deltaY * (event.deltaMode === 1 ? 0.05 : event.ctrlKey ? 0.01 : 0.002)), event.clientX, event.clientY);
    };
    area?.addEventListener("wheel", onWheel, { passive: false });
    return () => area?.removeEventListener("wheel", onWheel);
  }, [zoomBy]);

  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const dragged = useRef(false);
  function press(event: PointerEvent) {
    if (event.button !== 0) return;
    if (fingers.current.size === 0) dragged.current = false;
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }
  function drag(event: PointerEvent<HTMLElement>) {
    const from = fingers.current.get(event.pointerId);
    if (!from) return;
    const to = { x: event.clientX, y: event.clientY };
    if (!dragged.current) {
      if (Math.hypot(to.x - from.x, to.y - from.y) < 5) return;
      dragged.current = true;
      cancelAnimationFrame(flight.current);
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    fingers.current.set(event.pointerId, to);
    const other = [...fingers.current].find(([id]) => id !== event.pointerId)?.[1];
    // With two fingers, each moves the map by half.
    const share = other ? 0.5 : 1;
    // The brain's middle stays in view, so the map can't get lost.
    const { clientWidth, clientHeight } = event.currentTarget;
    const within = (value: number, size: number) => Math.min(size / 2, Math.max(-size / 2, value));
    look({ ...camera.current, x: within(camera.current.x + (to.x - from.x) * share, clientWidth), y: within(camera.current.y + (to.y - from.y) * share, clientHeight) });
    if (other) zoomBy(Math.hypot(to.x - other.x, to.y - other.y) / (Math.hypot(from.x - other.x, from.y - other.y) || 1), (to.x + other.x) / 2, (to.y + other.y) / 2);
  }
  const lift = (event: PointerEvent) => void fingers.current.delete(event.pointerId);
  function zoomButton(by: number) {
    const area = areaRef.current?.getBoundingClientRect();
    if (area) zoomBy(by, area.left + area.width / 2, area.top + area.height / 2);
  }

  const lastRandom = useRef<string | null>(null);
  function openRandom() {
    lastRandom.current = randomTopic(concepts, lastRandom.current);
    if (lastRandom.current) setSelection({ id: lastRandom.current });
  }
  function choose(id: string) {
    setSelection({ id });
    setQuery("");
  }

  // Something was just saved: its dot flies into the brain, and then it opens.
  const [landedId, setLandedId] = useState<string | null>(null);
  const [landed, setLanded] = useState(0);
  const arriving = added && added !== landedId && byId.has(added) ? added : null;
  const opening = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(opening.current), []);
  const land = useCallback(() => {
    if (!arriving) return;
    setLandedId(arriving);
    setLanded((count) => count + 1);
    window.history.replaceState(null, "", "/universe"); // so loading the page again doesn't repeat it
    opening.current = setTimeout(() => setSelection({ id: arriving }), 500);
  }, [arriving]);

  const topicHref = (id: string) => (visiting ? `/u/${visiting}/${id}` : `/concepts/${id}`);
  const matches = query.trim()
    ? concepts.filter((c) => findable(c, query)).slice(0, 6)
    : [];
  // The panel keeps its topic while it slides away.
  const [shownId, setShownId] = useState<string | null>(null);
  if (selectedId && selectedId !== shownId) setShownId(selectedId);
  useEffect(() => {
    if (selectedId) return;
    const timer = setTimeout(() => setShownId(null), 500);
    return () => clearTimeout(timer);
  }, [selectedId]);
  const selected = shownId ? byId.get(shownId) : undefined;
  const connections = selected
    ? relationships
        .filter((r) => r.source === selected.id || r.target === selected.id)
        .map((r) => {
          const outgoing = r.source === selected.id;
          return { id: r.id, outgoing, type: r.type, explanation: r.explanation, other: byId.get(outgoing ? r.target : r.source) };
        })
    : [];

  return (
    <div className={`flex flex-col ${visiting ? "h-full" : "h-[calc(100dvh-var(--bottom-nav))] md:h-dvh"}`}>
      {!visiting && <div className="relative z-10 flex flex-wrap items-center gap-3 px-4 py-3 md:px-6 md:py-4">
        <h1 className="display mr-3 text-[28px] leading-[34px] max-md:w-full">Brain</h1>
        <div className="relative min-w-52 flex-1 md:max-w-xs">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Find a concept"
            placeholder="Find a concept or #tag"
            className="field !min-h-11"
          />
          {matches.length > 0 && (
            <ul className="absolute inset-x-0 top-full mt-1 overflow-hidden rounded-[14px] bg-panel shadow-lg">
              {matches.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => choose(c.id)} className="flex min-h-11 w-full cursor-pointer items-center gap-3 px-4 text-left hover:bg-chip">
                    <span className="flex-1">{c.title}</span>
                    <span className="truncate text-xs text-muted">{c.tags.map((tag) => `#${tag}`).join(" ")}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {main && <p className="text-sm text-muted">{`Showing the ${main.size} most connected of ${concepts.length} topics.`}</p>}
        {concepts.some((c) => c.isSample) && (
          <form action={clearSamples} className="flex items-center gap-1 text-sm text-soft">
            These are examples, to show how Curio works.
            <ExamplesButtons />
          </form>
        )}
        <p className="ml-auto hidden text-xs text-muted md:block">
          {concepts.filter((c) => !c.exploreLater).length} concepts · {relationships.length} connections · dashed = not connected yet
        </p>
        <Link href="/people" transitionTypes={["nav-forward"]} aria-label="Visit other brains" title="Visit other brains" className="icon-button -order-1 max-md:absolute max-md:top-2 max-md:right-3 md:order-none md:-mx-2">
          <Users aria-hidden="true" size={23} />
        </Link>
        {news && <RecapBanner news={news} />}
      </div>}

      <div className="relative flex min-h-0 flex-1 flex-col overflow-clip md:flex-row">
        <section
          ref={areaRef}
          aria-label="Knowledge graph"
          className="relative min-h-0 flex-1 cursor-grab touch-none overflow-clip select-none active:cursor-grabbing"
          onPointerDown={press}
          onPointerMove={drag}
          onPointerUp={lift}
          onPointerCancel={lift}
          onClickCapture={(event) => {
            if (!dragged.current || event.detail === 0) return; // from the keyboard
            dragged.current = false;
            event.stopPropagation(); // the end of a drag, not a press
          }}
          onClick={(event) => !(event.target as Element).closest("button, a") && setSelection(null)}
        >
          <div ref={worldRef} className="absolute top-1/2 left-1/2 size-0" style={{ visibility: "hidden" }}>
            <div className="absolute" style={{ left: -BRAIN.width / 2, top: -BRAIN.height / 2, zIndex: BRAIN_LAYER }}>
              <Brain {...BRAIN} tint={tint} landed={landed} onTap={openRandom} onTurn={place} facing={chosen} />
            </div>
            {lines.map((line) => {
              const active = selectedId !== null && line.ends.includes(selectedId);
              return <span key={line.id} data-part={`line-${line.id}`} aria-hidden="true" className={`absolute top-0 left-0 ${active ? "h-0.5 bg-accent" : "h-[1.5px] bg-line"}`} style={{ width: LINE }} />;
            })}
            {lines
              .filter((line) => line.type && selectedId !== null && line.ends.includes(selectedId))
              .map((line) => (
                <span key={line.id} data-part={`label-${line.id}`} className="pointer-events-none absolute top-0 left-0 rounded-md bg-bg px-2 py-0.5 text-xs whitespace-nowrap" style={{ zIndex: 98 }}>
                  {line.type}
                </span>
              ))}
            {planets.map(({ person }) => (
              <Link key={person.handle} href={`/u/${person.handle}`} transitionTypes={["nav-forward"]} draggable={false} data-part={`planet-${person.handle}`} aria-label={`${person.name}’s brain, in your orbit${person.fresh ? `, ${person.fresh} new` : ""}`} title={person.name} className={`absolute top-0 left-0 rounded-full bg-bg ${person.fresh ? "shadow-[0_0_18px_4px_color-mix(in_srgb,var(--accent)_69%,transparent)]" : ""}`}>
                <Avatar person={person} size={PLANET} />
              </Link>
            ))}
            {topics.map((topic) => {
              const active = topic.id === selectedId;
              const personal = topic.status === "personal";
              const look = active ? "bg-fill text-on-fill" : topic.exploreLater ? "bg-raised text-soft" : personal ? "bg-personal-tint text-personal" : topic.connected ? "bg-tint text-ink" : "border border-dashed border-line text-muted";
              return (
                <button key={topic.id} type="button" data-part={`topic-${topic.id}`} onClick={() => choose(topic.id)} aria-pressed={active} className="absolute top-0 left-0 cursor-pointer rounded-full bg-bg">
                  <span className={`flex h-11 items-center gap-1.5 rounded-full px-4 text-sm whitespace-nowrap ${active || topic.isMaster ? "font-semibold" : ""} ${look}`}>
                    {topic.exploreLater && <Rabbit role="img" aria-label="Rabbit Hole:" size={15} className="flex-none text-accent" />}
                    {personal && !topic.exploreLater && <Feather role="img" aria-label="Personal view:" size={14} className="flex-none" />}
                    {topic.title}
                  </span>
                </button>
              );
            })}
          </div>
          {arriving && <NewDot key={arriving} onLand={land} />}
          <div className="absolute right-4 bottom-4 flex flex-col overflow-hidden rounded-[14px] bg-panel text-accent max-md:hidden">
            <MapButton label="Zoom in" Icon={Plus} onClick={() => zoomButton(1.25)} />
            <MapButton label="Zoom out" Icon={Minus} onClick={() => zoomButton(0.8)} />
            <MapButton label="Fit view" Icon={Maximize} onClick={() => flyTo(fitted())} />
          </div>
        </section>

        {selected && (
          <aside ref={panelRef} aria-label="Concept details" inert={!selectedId} data-closing={selectedId ? undefined : ""} className="details flex flex-none flex-col gap-4 overflow-y-auto bg-panel p-5 max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:z-10 max-md:max-h-[66%] max-md:rounded-t-[28px] max-md:shadow-[0_-6px_24px_rgb(0_0_0/0.16)] md:data-closing:hidden md:w-[360px] md:rounded-none md:p-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <h2 className="display text-[32px] leading-[38px]">{selected.title}</h2>
                <button type="button" aria-label="Close" onClick={() => setSelection(null)} className="-mt-1 -mr-2 flex size-11 flex-none cursor-pointer items-center justify-center rounded-full text-accent hover:bg-raised">
                  <X aria-hidden="true" size={22} />
                </button>
              </div>
              <p className="text-soft">{selected.shortDescription || "No description yet"}</p>
              <Badges status={selected.status} tags={selected.tags} linked={!visiting} />
            </div>
            {selected.images.length > 0 && (
              <div className="-mx-5 flex flex-none gap-2.5 overflow-x-auto px-5 md:-mx-6 md:px-6">
                {selected.images.map((id, index) => (
                  <a key={id} href={`/images/${id}`} target="_blank" rel="noreferrer" className={selected.images.length === 1 ? "w-full" : "flex-none"}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- private, so Next.js can't resize it */}
                    <img src={`/images/${id}`} alt={`${selected.title}, image ${index + 1}`} className={`h-40 rounded-[16px] bg-raised object-cover ${selected.images.length === 1 ? "w-full" : "w-52"}`} />
                  </a>
                ))}
              </div>
            )}
            {selected.exploreLater ? (
              <p className="text-muted">One of your Rabbit Holes. Starting it makes it a Master topic.</p>
            ) : (
              <div className="flex flex-col gap-2">
                <h3 className="eyebrow">Connections</h3>
                {connections.length === 0 && <p className="text-muted">{selected.isMaster ? "No curios yet." : "Not connected yet."}</p>}
                {connections.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => c.other && choose(c.other.id)}
                    className="flex cursor-pointer flex-col gap-0.5 rounded-[10px] bg-raised p-3 text-left hover:bg-chip"
                  >
                    <span className="text-xs text-muted">{c.outgoing ? `${c.type} →` : `← ${c.type}`}</span>
                    <span>{c.other?.title}</span>
                    {c.explanation && <span className="text-xs text-muted">{c.explanation}</span>}
                  </button>
                ))}
              </div>
            )}
            <div className="mt-auto flex gap-2 pt-2">
              {visiting ? null : selected.exploreLater ? (
                <form action={startConcept.bind(null, selected.id)} className="flex flex-1">
                  <StartButton />
                </form>
              ) : (
                <Link href={`/concepts/${selected.id}#connections`} transitionTypes={["nav-forward"]} className="btn btn-outline flex-1">
                  Connect
                </Link>
              )}
              <Link href={topicHref(selected.id)} transitionTypes={["nav-forward"]} className="btn btn-secondary flex-1 !px-3 whitespace-nowrap">
                {visiting ? "Open topic" : "Open full note"}
              </Link>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

function ExamplesButtons() {
  const { pending } = useFormStatus();
  return (
    <>
      <button type="submit" formAction={keepSamples} disabled={pending} className="min-h-11 cursor-pointer px-2 font-semibold text-accent">
        Keep
      </button>
      <button type="submit" disabled={pending} className="min-h-11 cursor-pointer px-2 font-semibold text-accent">
        Remove
      </button>
    </>
  );
}

function StartButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-primary flex-1 !px-3 whitespace-nowrap">
      Start exploring
    </button>
  );
}

function MapButton({ label, Icon, onClick }: { label: string; Icon: LucideIcon; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="flex size-11 cursor-pointer items-center justify-center hover:bg-raised">
      <Icon aria-hidden="true" size={18} />
    </button>
  );
}
