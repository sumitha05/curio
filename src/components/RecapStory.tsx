"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type CSSProperties, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Brain } from "@/components/Brain";
import { CardLooks, SharePicture } from "@/components/CardLooks";
import { Cover } from "@/components/Cover";
import { DotArt } from "@/components/Dots";
import type { Form } from "@/lib/halftone";
import { isYear, markSeen, monthName, periodName, plural, previousName } from "@/lib/recap-words";
import { type Author, BLUE, CARD_WIDTH, cardStyles, drawRecap, NIGHT, type Recap, recapDots, SHAPES } from "@/lib/share-card";
import css from "./recap.module.css";

const VIOLET = "#2b1f63";
const nothing = () => {};
const inTurn = (order: number) => ({ "--order": order }) as CSSProperties;

type Topic = Recap["shown"][number];
type Page = { id: string; back: string; behind?: ReactNode; body: (open: boolean) => ReactNode };

/** A month or a year, told in pages to press, swipe or go through with the arrow keys. The last one is a picture to share. */
export function RecapStory({ recap, author, color }: { recap: Recap; author: Author; color: string | null }) {
  const router = useRouter();
  const [at, setAt] = useState(0);
  const [reached, setReached] = useState(0); // the furthest page that was opened
  const pages = pagesOf(recap, color);
  const last = pages.length; // the picture
  const backs = [...pages.map(({ back }) => back), "#1b2230"];

  const box = useRef<HTMLDialogElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => markSeen(recap.period), [recap.period]);
  useEffect(() => {
    if (!box.current?.open) box.current?.showModal(); // over everything, and the page behind it can't be reached
    next.current?.focus(); // not something on the first page, which goes away
  }, []);
  const go = useCallback(
    (to: number) => {
      if (to < 0 || to > last) return;
      setAt(to);
      setReached((old) => Math.max(old, to));
    },
    [last],
  );
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") go(at + 1);
      if (event.key === "ArrowLeft") go(at - 1);
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [at, go]);
  const close = () => {
    const history = (window as { navigation?: { canGoBack: boolean } }).navigation;
    if (history?.canGoBack) router.back();
    else router.replace("/universe");
  };

  const press = useRef<{ x: number; y: number } | null>(null);
  return (
    <dialog
      ref={box}
      aria-label={`Your ${periodName(recap.period)} recap`}
      data-theme="dark"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none touch-pan-y overflow-hidden text-white transition-colors duration-[900ms] select-none"
      style={{ backgroundColor: backs[at] }}
      onPointerDown={(event) => {
        press.current = (event.target as Element).closest("button, a, canvas[role=img]") ? null : { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={(event) => {
        const from = press.current;
        press.current = null;
        if (!from) return;
        const x = event.clientX - from.x;
        if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(event.clientY - from.y)) return go(at + (x < 0 ? 1 : -1));
        if (Math.hypot(x, event.clientY - from.y) > 10 || at === last) return;
        go(at + (event.clientX < innerWidth * 0.28 ? -1 : 1));
      }}
      onPointerCancel={() => (press.current = null)}
    >
      {pages.map(({ id, behind, body }, i) => (
        <section key={id} aria-hidden={i !== at} inert={i !== at} data-on={i === at ? "" : undefined} data-past={i < at ? "" : undefined} data-opened={i <= reached ? "" : undefined} className={css.page}>
          {i <= reached + 1 && (
            <>
              {behind && <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">{behind}</div>}
              <div className={`relative mx-auto flex h-full max-w-[460px] flex-col justify-end px-7 pt-16 pb-28 ${id === "star" ? "" : "md:justify-center"}`}><div className={css.fit}>{body(i <= reached)}</div></div>
            </>
          )}
        </section>
      ))}
      <section aria-hidden={at !== last} inert={at !== last} data-on={at === last ? "" : undefined} className={css.page}>
        {reached >= last - 1 && <ToShare recap={recap} author={author} color={color} />}
      </section>

      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-linear-to-b from-black/45 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 top-2 mx-auto flex max-w-[460px] items-center pr-3 pl-7">
        <div role="status" aria-label={`Page ${at + 1} of ${last + 1}`} className="flex flex-1 items-center gap-[7px]">
          {backs.map((_, i) => (
            <span key={i} className={`h-[7px] rounded-full bg-white transition-all duration-700 ${i === at ? "w-6" : "w-[7px]"} ${i <= at ? "" : "opacity-40"}`} />
          ))}
        </div>
        <button type="button" aria-label="Close" onClick={close} className="pointer-events-auto flex size-11 cursor-pointer items-center justify-center rounded-full hover:bg-white/15">
          <X aria-hidden="true" size={24} />
        </button>
      </div>
      {at < last && (
        <div className="absolute inset-x-0 bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] mx-auto flex max-w-[460px] px-7">
          <button ref={next} type="button" onClick={() => go(at + 1)} className="btn min-h-[52px] flex-1 bg-white/20 text-base text-white backdrop-blur-md hover:bg-white/30">
            Next
          </button>
        </div>
      )}
    </dialog>
  );
}

function ToShare({ recap, author, color }: { recap: Recap; author: Author; color: string | null }) {
  const card = useRef<HTMLCanvasElement>(null);
  const [lookId, setLook] = useState("night");
  const looks = cardStyles(color);
  const look = looks.find(({ id }) => id === lookId) ?? looks[0];
  const key = JSON.stringify([recap, author, look]);
  useEffect(() => {
    let old = false;
    const [recap, author, look] = JSON.parse(key);
    if (card.current) drawRecap(card.current, recap, author, look, () => old);
    return () => {
      old = true;
    };
  }, [key]);
  return (
    <div className="mx-auto flex h-full max-w-[460px] flex-col items-stretch justify-center gap-5 px-7 pt-14 pb-5">
      <canvas ref={card} role="img" aria-label={`A card with your ${periodName(recap.period)} recap`} className="mx-auto max-h-[calc(100dvh-15rem)] max-w-full rounded-[24px] shadow-[0_0_0_1px_#3a4558]" style={{ aspectRatio: `${CARD_WIDTH} / ${SHAPES.story}` }} />
      <CardLooks looks={looks} look={look} onLook={setLook} />
      <SharePicture card={card} name={`curio-${recap.period}`} className="bg-white text-[#2a42aa] hover:opacity-90" />
    </div>
  );
}

function pagesOf(recap: Recap, color: string | null): Page[] {
  const year = isYear(recap.period);
  const name = year ? recap.period : monthName(recap.period);
  const pages: Page[] = [
    {
      id: "start",
      back: NIGHT.back,
      behind: <Breathing words={recap.period} form={year ? "burst" : "ripple"} />,
      body: () => (
        <>
          <Rise className="flex justify-center pb-7">
            <div className="[zoom:0.85] md:[zoom:1]">
              <Brain width={320} height={284} night={NIGHT.back} tint={color} facing={null} onTap={nothing} onTurn={nothing} label="Your brain" />
            </div>
          </Rise>
          <Line order={1} size={22} soft>Your</Line>
          <Line order={2} size={year ? 150 : Math.min(112, (340 / name.length) * 2.35)} display>{name}</Line>
          <Line order={3} size={19} soft>{year ? "A year of things you found, and how they came together." : "What you found, and how it came together."}</Line>
        </>
      ),
    },
  ];
  if (recap.topics > 0) {
    const change = recap.before === null ? null : recap.topics - recap.before;
    pages.push({
      id: "topics",
      back: BLUE.back,
      body: (open) => (
        <>
          {recap.shown.length > 0 && <Gliding topics={recap.shown} />}
          <Count order={1} size={140} to={recap.topics} open={open} />
          <Line order={2} size={26}>{recap.topics === 1 ? "new topic in your brain" : "new topics in your brain"}</Line>
          {change !== null && <Line order={3} size={17} soft>{change === 0 ? `As many as in ${previousName(recap.period)}.` : `${Math.abs(change)} ${change > 0 ? "more" : "fewer"} than in ${previousName(recap.period)}.`}</Line>}
        </>
      ),
    });
  }
  if (recap.notes > 0 || recap.connections > 0) {
    pages.push({
      id: "made",
      back: VIOLET,
      behind: recap.photos.length === 0 ? <Breathing words="made" form="weave" /> : undefined,
      body: (open) => (
        <>
          {recap.photos.length > 0 && <Prints ids={recap.photos.slice(-4)} />}
          <div className="flex gap-7">
            {recap.notes > 0 && (
              <div className="flex-1">
                <Count order={2} size={112} to={recap.notes} open={open} />
                <Line order={3} size={19}>{recap.notes === 1 ? "note written" : "notes written"}</Line>
              </div>
            )}
            {recap.connections > 0 && (
              <div className="flex-1">
                <Count order={4} size={112} to={recap.connections} open={open} />
                <Line order={5} size={19}>{recap.connections === 1 ? "connection made" : "connections made"}</Line>
              </div>
            )}
          </div>
        </>
      ),
    });
  }
  const calendar = recapDots(recap.period, recap.parts, 100);
  pages.push({
    id: "when",
    back: BLUE.back,
    behind: <Breathing words="when" form="spiral" />,
    body: () => (
      <>
        <div className="pb-8">
          <svg aria-hidden="true" viewBox={`0 0 100 ${calendar.height}`} data-year={year ? "" : undefined} className={`w-full ${css.filled}`}>
            {calendar.dots.map((dot, i) => (
              <circle key={i} cx={dot.x} cy={dot.y} r={dot.r} fill="#fff" opacity={dot.faint ? 0.35 : 1} />
            ))}
          </svg>
          {year && (
            <Rise order={1} className="flex pt-2 text-center text-xs text-[#d5dcf3]">
              {[..."JFMAMJJASOND"].map((letter, i) => (
                <span key={i} aria-hidden="true" className="flex-1">{letter}</span>
              ))}
            </Rise>
          )}
        </div>
        <Line order={2} size={72} display>{plural(recap.days, "curious day")}</Line>
        {recap.run > 1 && <Line order={3} size={19} soft>{`Your longest streak was ${recap.run} days in a row.`}</Line>}
      </>
    ),
  });
  if (recap.tags.length > 0) {
    pages.push({
      id: "tags",
      back: NIGHT.back,
      body: () => (
        <>
          <Line order={0} size={19} soft>You kept coming back to</Line>
          <div className="flex flex-col gap-3.5 pt-4.5">
            {recap.tags.map(({ tag, count, topic }, i) => (
              <Rise key={tag} order={i + 1} className="flex items-center gap-4.5">
                <Cover topic={{ ...topic, isMaster: true }} className={`flex-none rounded-[22px] ${i === 0 ? "size-28" : "size-19"}`} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display tracking-[0.02em]" style={{ fontSize: i === 0 ? 60 : 40, lineHeight: 1.1 }}>{tag}</p>
                  <p className="truncate text-[#d5dcf3]">{count === 1 ? topic.title : `${topic.title} and ${count - 1} more`}</p>
                </div>
              </Rise>
            ))}
          </div>
        </>
      ),
    });
  }
  const { star } = recap;
  if (star) {
    const grown = [star.notes > 0 && plural(star.notes, "note"), star.links > 0 && plural(star.links, "connection")].filter(Boolean).join(" and ");
    pages.push({
      id: "star",
      back: BLUE.back,
      behind: (
        <div className="absolute inset-x-0 top-0 h-[58%] overflow-hidden [mask-image:linear-gradient(to_bottom,black_25%,transparent)]">
          <Cover topic={star.image ? star : { ...star, isMaster: true, status: "unverified" }} gap={15} className={`size-full ${css.zoom}`} />
        </div>
      ),
      body: () => (
        <>
          <Line order={0} size={19} soft>You went deepest into</Line>
          <Line order={1} size={star.title.length > 22 ? 54 : 78} display>{star.title}</Line>
          <Line order={2} size={19} soft>{`It got ${grown}.`}</Line>
          <Rise order={3} className="flex pt-4.5">
            <Link href={`/concepts/${star.id}`} className="btn min-h-12 bg-white text-[#2a42aa] hover:opacity-90">
              Open topic
            </Link>
          </Rise>
        </>
      ),
    });
  }
  if (recap.likes > 0 || recap.followers > 0) {
    pages.push({
      id: "others",
      back: VIOLET,
      behind: <Breathing words="others" form="ripple" />,
      body: () => (
        <>
          <Line order={0} size={19} soft>And others noticed</Line>
          {recap.followers > 0 && <Line order={1} size={78} display>{plural(recap.followers, "new follower")}</Line>}
          {recap.likes > 0 && <Line order={2} size={78} display>{plural(recap.likes, "like")}</Line>}
        </>
      ),
    });
  }
  return pages;
}

/** Something that floats up into its place, in its turn. */
function Rise({ order = 0, className = "", children }: { order?: number; className?: string; children: ReactNode }) {
  return (
    <div className={`${css.rise} ${className}`} style={inTurn(order)}>
      {children}
    </div>
  );
}

/** Words on a page. */
function Line({ order, size, display, soft, children }: { order: number; size: number; display?: boolean; soft?: boolean; children: ReactNode }) {
  return (
    <p className={`break-words ${css.rise} ${display ? "font-display tracking-[0.01em]" : "font-semibold"} ${soft ? "text-[#d5dcf3]" : ""}`} style={{ ...inTurn(order), fontSize: size, lineHeight: display ? 1.02 : 1.4 }}>
      {children}
    </p>
  );
}

/** A number that counts up once its page opens. */
function Count({ to, order, size, open }: { to: number; order: number; size: number; open: boolean }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!open) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now() + 150 + order * 130;
    const length = Math.min(1500, 500 + to * 30);
    let frame = requestAnimationFrame(function next(time) {
      const part = still ? 1 : Math.min(1, Math.max(0, (time - start) / length));
      setNow(Math.round(to * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(next);
    });
    return () => cancelAnimationFrame(frame);
  }, [open, to, order]);
  return (
    <Line order={order} size={size} display>
      <span aria-hidden="true">{now}</span>
      <span className="sr-only">{to}</span>
    </Line>
  );
}

/** Dots behind a page, which slowly grow and shrink like breathing. */
function Breathing({ words, form }: { words: string; form: Form }) {
  return (
    <div className={`absolute inset-x-0 top-0 h-[70%] text-[#a3b4ff] ${css.breathing}`}>
      <DotArt words={words} form={form} gap={17} vanish />
    </div>
  );
}

const TILE = 150; // a picture and the space after it

/** Topics as pictures in two rows that glide past in opposite directions, from one edge of the screen to the other. */
function Gliding({ topics }: { topics: Topic[] }) {
  const half = Math.ceil(topics.length / 2);
  const rows = topics.length < 4 ? [topics] : [topics.slice(0, half), topics.slice(half)];
  return (
    <Rise className="relative left-1/2 -ml-[calc(50vw/var(--fit))] flex w-[calc(100vw/var(--fit))] flex-col gap-3 overflow-hidden pb-8">
      {rows.map((row, i) => {
        // Enough to fill a wide screen, and then the same again.
        const once = Array.from({ length: Math.ceil(2600 / (TILE * row.length)) }, () => row).flat();
        return (
          <div key={i} aria-hidden="true" className={`flex w-max ${css.glide} ${i === 1 ? css.back : ""}`} style={{ "--time": `${once.length * TILE * 0.042}s` } as CSSProperties}>
            {[...once, ...once].map((topic, j) => (
              <div key={j} className="relative mr-3 flex h-[172px] w-[138px] flex-none items-end overflow-hidden rounded-[20px] bg-[#0d1017]">
                {topic.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/images/${topic.image}`} alt="" className="absolute inset-0 size-full object-cover" />
                ) : (
                  <span className={`absolute inset-x-0 top-0 h-[142px] ${topic.status === "personal" ? "text-[#ff9fc0]" : "text-[#a3b4ff]"}`}>
                    <DotArt words={topic.title} gap={10} />
                  </span>
                )}
                <span className="absolute inset-0 bg-linear-to-b from-[#0d1017]/0 from-35% to-[#0d1017]" />
                <span className="relative line-clamp-2 p-3 font-display text-[21px] leading-[22px] tracking-[0.02em]">{topic.title}</span>
              </div>
            ))}
          </div>
        );
      })}
    </Rise>
  );
}

const TURNS = [-8, 5, -3, 9];
const DROPS = [0, 34, 8, 46];

/** Photos dealt onto the page one by one, like prints on a table. */
function Prints({ ids }: { ids: string[] }) {
  return (
    <div role="img" aria-label={ids.length === 1 ? "A photo from your notes" : `${ids.length} photos from your notes`} className="relative mb-7 h-[256px]">
      {ids.map((id, i) => (
        <div key={id} className={`absolute h-[205px] w-[180px] rounded-[12px] bg-white p-[7px] shadow-[0_8px_24px_rgb(0_0_0/0.4)] ${css.print}`} style={{ ...inTurn(i), "--turn": `${TURNS[i % 4]}deg`, top: DROPS[i % 4], left: `calc((100% - 180px) * ${ids.length === 1 ? 0.5 : i / (ids.length - 1)})` } as CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/images/${id}`} alt="" className="size-full rounded-[7px] bg-[#d8dde8] object-cover" />
        </div>
      ))}
    </div>
  );
}
