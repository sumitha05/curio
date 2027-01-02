"use client";

import { Feather, type LucideIcon, Check, Maximize, Minus, Plus, Rabbit, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { type PointerEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { clearSamples, keepSamples } from "@/app/actions";
import { Avatar, type Shown } from "@/components/Avatar";
import { DotArt } from "@/components/Dots";
import { NewDot } from "@/components/NewDot";
import { RecapBanner, type RecapNews } from "@/components/RecapBanner";
import { TopicSheet } from "@/components/TopicSheet";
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
  const covered = useRef(0); // how much of the map's height the sheet covers
  const onHeight = useCallback((height: number) => void (covered.current = height), []);
  const close = useCallback(() => setSelection(null), []);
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

  // A chosen topic comes to the front. On a phone, where the details take up half the screen, it also moves to the middle. On a computer they pop up from it, and the map stays as it is.
  const chosen = useMemo(() => {
    const topic = selection && topics.find((t) => t.id === selection.id);
    return topic ? { topic, angle: facing(topic) } : null;
  }, [selection, topics]);
  const opened = useRef(false);
  useEffect(() => {
    if ((!chosen && !opened.current) || window.innerWidth >= 768) return;
    opened.current = true;
    const timer = setTimeout(() => {
      const all = fitted();
      const zoom = Math.max(0.9, all.zoom);
      flyTo(chosen ? { x: 0, y: -project(chosen.topic, { turn: chosen.angle, tilt: REST_TILT }).y * zoom - covered.current / 2, zoom } : all);
    }, 60); // once the details are there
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
    <div className={`relative flex flex-col overflow-clip ${visiting ? "h-full" : "h-[calc(100dvh-var(--bottom-nav))] md:h-dvh"}`}>
      {!visiting && <div className="relative z-15 flex flex-wrap items-center gap-3 px-4 py-3 md:px-6 md:py-4">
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
            <ul className="absolute z-10 inset-x-0 top-full mt-1 overflow-hidden rounded-[14px] bg-panel shadow-lg">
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
        <Link href="/people" transitionTypes={["nav-forward"]} aria-label="Visit other brains" title="Visit other brains" className="icon-button -order-1 max-md:absolute max-md:top-2 max-md:right-3 md:order-last md:ml-auto">
          <Users aria-hidden="true" size={23} />
        </Link>
        {news && (
          <div className="w-full md:max-w-md">
            <RecapBanner news={news} />
          </div>
        )}
      </div>}

      <div className="relative flex min-h-0 flex-1 flex-col">
        {!visiting && concepts.some((c) => c.isSample) && <Examples concepts={concepts} />}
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
                <button key={topic.id} type="button" data-part={`topic-${topic.id}`} onClick={() => choose(topic.id)} aria-pressed={active} className={`absolute top-0 left-0 cursor-pointer rounded-full bg-bg ${active ? "md:invisible" : ""}`}>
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
          <MapKey concepts={all} connections={relationships.length} />
          <div className="absolute right-4 bottom-4 flex flex-col overflow-hidden rounded-[14px] bg-panel text-accent max-md:hidden">
            <MapButton label="Zoom in" Icon={Plus} onClick={() => zoomButton(1.25)} />
            <MapButton label="Zoom out" Icon={Minus} onClick={() => zoomButton(0.8)} />
            <MapButton label="Fit view" Icon={Maximize} onClick={() => flyTo(fitted())} />
          </div>
        </section>
      </div>
      {selected && <TopicSheet topic={selected} connections={connections} open={selectedId !== null} href={topicHref(selected.id)} visiting={!!visiting} onGo={choose} onClose={close} onHeight={onHeight} />}
    </div>
  );
}

/** Says which topics someone new didn't add themselves, and what to do with them. */
function Examples({ concepts }: { concepts: GraphConcept[] }) {
  const samples = concepts.filter((c) => c.isSample);
  const holes = samples.every((c) => c.exploreLater);
  return (
    <form action={clearSamples} className="z-10 mx-4 mb-2 flex max-w-md flex-none overflow-hidden rounded-[22px] bg-panel md:mx-6 xl:absolute xl:bottom-20 xl:left-5 xl:m-0 xl:w-[290px] xl:flex-col xl:shadow-[0_6px_18px_rgb(0_0_0/0.16)]">
      <div className="relative w-24 flex-none bg-tint text-accent xl:h-24 xl:w-full">
        <DotArt words="The Voynich manuscript" form="hole" gap={8} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-4">
        <h2 className="display text-[23px] leading-7">{!holes ? "Some examples to start" : samples.length === 1 ? "A Rabbit Hole to start" : "Two Rabbit Holes to start"}</h2>
        <p className="text-[13px] leading-[19px] text-soft">{holes ? "Curious things to look into later. We picked these, so keep them or clear them out." : "We added these to show how Curio works. Keep them or clear them out."}</p>
        <ExamplesButtons />
      </div>
    </form>
  );
}

function ExamplesButtons() {
  const { pending } = useFormStatus();
  return (
    <div className="mt-2 flex gap-2">
      <button type="submit" formAction={keepSamples} disabled={pending} className="btn btn-outline flex-1 !gap-1.5 !px-3">
        <Check aria-hidden="true" size={17} />
        Keep
      </button>
      <button type="submit" disabled={pending} className="btn btn-secondary flex-1 !gap-1.5 !px-3">
        <Trash2 aria-hidden="true" size={16} />
        Remove
      </button>
    </div>
  );
}

/** What is on the map, and what each look of it means. */
function MapKey({ concepts, connections }: { concepts: (GraphConcept & { connected: boolean })[]; connections: number }) {
  const topics = concepts.filter((c) => !c.exploreLater);
  const holes = concepts.length - topics.length;
  const loose = topics.filter((c) => !c.connected && c.status !== "personal").length;
  const personal = topics.filter((c) => c.status === "personal").length;
  const parts = [
    { count: topics.length, one: "concept", many: "concepts", mark: <span className="h-3 w-5 rounded-full bg-tint ring-1 ring-accent/40" /> },
    { count: connections, one: "connection", many: "connections", mark: <span className="h-0.5 w-5 bg-line" /> },
    { count: loose, one: "not connected yet", many: "not connected yet", mark: <span className="h-3 w-5 rounded-full border border-dashed border-muted" /> },
    { count: personal, one: "personal view", many: "personal views", mark: <Feather size={14} className="text-personal" /> },
    { count: holes, one: "Rabbit Hole", many: "Rabbit Holes", mark: <Rabbit size={15} className="text-accent" /> },
  ].filter((part) => part.count > 0);
  return (
    <ul aria-label="What is on the map" className="pointer-events-none absolute bottom-4 left-5 flex max-w-[calc(100%-7rem)] flex-wrap gap-x-5 gap-y-1.5 rounded-[18px] bg-panel px-4 py-3 text-xs text-soft max-md:hidden">
      {parts.map(({ count, one, many, mark }) => (
        <li key={many} className="flex items-center gap-2 whitespace-nowrap">
          <span aria-hidden="true" className="flex items-center">{mark}</span>
          {count} {count === 1 ? one : many}
        </li>
      ))}
    </ul>
  );
}

function MapButton({ label, Icon, onClick }: { label: string; Icon: LucideIcon; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="flex size-11 cursor-pointer items-center justify-center hover:bg-raised">
      <Icon aria-hidden="true" size={18} />
    </button>
  );
}
