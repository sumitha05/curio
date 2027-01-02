"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { type PointerEvent, useEffect, useLayoutEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { startConcept } from "@/app/actions";
import { Badges } from "@/components/Badges";
import type { GraphConcept } from "@/components/GraphView";

const HANDLE = 26;
const TOP = 14; // on a computer, where there is no handle

export type Connection = { id: string; outgoing: boolean; type: string; explanation: string; other?: { id: string; title: string } };
type Props = {
  topic: GraphConcept;
  connections: Connection[];
  open: boolean; // it keeps its topic while it slides away
  href: string;
  visiting: boolean;
  onGo: (id: string) => void;
  onClose: () => void;
  onHeight: (height: number) => void;
};

const GLIDE = { duration: 500, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const wide = () => matchMedia("(width >= 48rem)").matches;

/** The chosen topic. On a phone it is in a sheet over the map like the app's (mobile/src/components/TopicSheet.tsx), which always
 * has its full height and is moved down until only its content shows. On a computer the map goes soft, the topic comes
 * forward out of it, and the same things pop up beside it on a line. */
export function TopicSheet({ topic, connections, open, href, visiting, onGo, onClose, onHeight }: Props) {
  const all = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const from = useRef<number | null>(null); // where the handle was taken

  // Where everything goes, and how tall it is.
  useLayoutEffect(() => {
    const [box, outer, inner, name] = [all.current, sheet.current, content.current, pill.current];
    if (!box || !outer || !inner || !name) return;
    const put = (key: string, size: number) => box.style.setProperty(key, `${Math.round(size)}px`);
    const measure = () => {
      if (wide()) {
        const room = box.clientWidth - 32 - name.offsetWidth - outer.offsetWidth;
        const gap = Math.max(16, Math.min(72, room));
        const start = 16 + Math.max(0, (room - gap) / 2);
        put("--name-x", start);
        put("--line-x", start + name.offsetWidth);
        put("--line-width", gap);
        put("--card-x", start + name.offsetWidth + gap);
        put("--shown", Math.min(box.clientHeight * 0.86, TOP + inner.offsetHeight));
        return;
      }
      const shown = open ? Math.min(outer.offsetHeight, HANDLE + inner.offsetHeight) : 0;
      put("--shown", shown);
      onHeight(shown);
    };
    outer.getBoundingClientRect(); // so it starts below the edge the first time
    measure();
    const sizes = new ResizeObserver(measure);
    for (const element of [box, outer, inner]) sizes.observe(element);
    return () => sizes.disconnect();
  }, [open, topic.id, onHeight]);

  // On a computer: the topic comes from its place on the map, and goes back there.
  useLayoutEffect(() => {
    const [box, name] = [all.current, pill.current];
    if (!box || !name) return;
    const node = box.parentElement?.querySelector<HTMLElement>(`[data-part="topic-${topic.id}"]`);
    box.getBoundingClientRect(); // so it starts closed the first time
    box.toggleAttribute("data-open", open);
    if (!wide()) return;
    if (open) sheet.current?.focus({ preventScroll: true });
    else if (!document.activeElement || document.activeElement === document.body || box.contains(document.activeElement)) node?.focus({ preventScroll: true });
    if (still()) return;
    const away = node?.style.transform ? node.getBoundingClientRect() : null; // without it, it wasn't on the map yet
    const here = { x: box.getBoundingClientRect().x + name.offsetLeft, y: box.getBoundingClientRect().y + name.offsetTop - name.offsetHeight / 2 };
    const there = away && { translate: `${away.x + away.width / 2 - here.x - name.offsetWidth / 2}px calc(-50% + ${away.y + away.height / 2 - here.y - name.offsetHeight / 2}px)`, scale: String(away.width / name.offsetWidth) };
    if (there) name.animate(open ? [there, { translate: "0 -50%", scale: "1" }] : [{ translate: "0 -50%", scale: "1" }, there], { ...GLIDE, fill: open ? "none" : "forwards" });
    if (open) line.current?.animate({ scale: ["0 1", "0 1", "1 1"], offset: [0, 0.3, 1] }, GLIDE);
  }, [open, topic.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function pull(down: number) {
    sheet.current?.style.setProperty("--pulled", `${Math.max(0, down)}px`);
    sheet.current?.toggleAttribute("data-dragging", down > 0);
  }
  function release(event: PointerEvent) {
    const down = from.current === null ? 0 : event.clientY - from.current;
    from.current = null;
    pull(0);
    if (down > 90) onClose();
  }

  const one = topic.images.length === 1;
  return (
    <div ref={all} className="topic-pop pointer-events-none absolute inset-0 z-20">
      <div aria-hidden="true" onClick={onClose} className="wash absolute inset-0 bg-bg/60 max-md:hidden" />
      <div ref={pill} aria-hidden="true" className="name absolute top-1/2 left-(--name-x) max-w-[min(280px,26%)] -translate-y-1/2 rounded-3xl bg-fill px-5 py-3 text-center leading-5 font-semibold break-words text-on-fill shadow-[0_0_36px_color-mix(in_srgb,var(--fill)_60%,transparent)] max-md:hidden">
        {topic.title}
      </div>
      <span ref={line} aria-hidden="true" className="name absolute top-1/2 left-(--line-x) h-0.5 w-(--line-width) origin-left -translate-y-1/2 bg-accent max-md:hidden" />
      <aside ref={sheet} tabIndex={-1} aria-label="Concept details" inert={!open} className="details pointer-events-auto absolute inset-x-0 bottom-0 flex h-[66%] flex-col overflow-hidden rounded-t-[28px] bg-panel shadow-[0_-6px_24px_rgb(0_0_0/0.16)] outline-none md:w-[min(380px,62%)] md:rounded-[28px] md:pt-3.5 md:shadow-[0_18px_60px_rgb(0_0_0/0.3)]">
        <div
          className="flex flex-none touch-none items-center justify-center md:hidden"
          style={{ height: HANDLE }}
          onPointerDown={(event) => {
            from.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => from.current !== null && pull(event.clientY - from.current)}
          onPointerUp={release}
          onPointerCancel={() => {
            from.current = null;
            pull(0);
          }}
        >
          <span className="h-[5px] w-11 rounded-full bg-line" />
        </div>
        <div key={topic.id} className="min-h-0 flex-1 overflow-y-auto overscroll-contain transition-opacity duration-200 starting:opacity-0">
          <div ref={content} className="flex flex-col gap-3.5 pb-6">
            <div className="flex items-start pr-2 pl-5">
              <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1.5">
                <h2 className="display text-[28px] leading-[34px] break-words">{topic.title}</h2>
                <p className="text-soft">{topic.shortDescription || "No description yet"}</p>
                <Badges status={topic.status} tags={topic.tags} linked={!visiting} />
              </div>
              <button type="button" aria-label="Close" onClick={onClose} className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-full text-accent hover:bg-raised">
                <X aria-hidden="true" size={24} />
              </button>
            </div>
            {topic.images.length > 0 && (
              <div className="flex flex-none gap-2.5 overflow-x-auto px-5">
                {topic.images.map((id, index) => (
                  <a key={id} href={`/images/${id}`} target="_blank" rel="noreferrer" className={one ? "w-full" : "flex-none"}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- private, so Next.js can't resize it */}
                    <img src={`/images/${id}`} alt={`${topic.title}, image ${index + 1}`} className={`rounded-2xl bg-raised object-cover ${one ? "h-[190px] w-full" : "h-[150px] w-[210px]"}`} />
                  </a>
                ))}
              </div>
            )}
            <div className="flex flex-col gap-3 px-5">
              {topic.exploreLater && (
                <>
                  <p className="text-muted">One of your Rabbit Holes. Starting it makes it a Master topic.</p>
                  {!visiting && (
                    <form action={startConcept.bind(null, topic.id)} className="flex">
                      <StartButton />
                    </form>
                  )}
                </>
              )}
              <Link href={href} transitionTypes={["nav-forward"]} className="btn btn-outline min-h-12 text-base">
                {visiting ? "Open topic" : "Open full note"}
              </Link>
              {!topic.exploreLater && <h3 className="heading mt-1">Connections</h3>}
              {!topic.exploreLater && connections.length === 0 && <p className="text-muted">{topic.isMaster ? "No curios yet." : "Not connected yet."}</p>}
              {connections.map((c) => (
                <button key={c.id} type="button" onClick={() => c.other && onGo(c.other.id)} className="flex cursor-pointer flex-col gap-px border-l-2 border-accent py-1 pl-3.5 text-left hover:opacity-75 active:opacity-60">
                  <span className="text-[13px] text-muted">{c.outgoing ? `${c.type} →` : `← ${c.type}`}</span>
                  <span>{c.other?.title}</span>
                  {c.explanation && <span className="text-[13px] text-muted">{c.explanation}</span>}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

function StartButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-primary min-h-12 flex-1 text-base">
      Start exploring
    </button>
  );
}
