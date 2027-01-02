"use client";

import { Check, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { type FormEvent, type ReactNode, useEffect, useEffectEvent, useRef, useState } from "react";
import { checkUsername, join, keep } from "@/app/welcome/actions";
import { Brain } from "@/components/Brain";
import { Logo } from "@/components/Logo";
import { GitHubMark, GoogleMark } from "@/components/Marks";
import { NewDot } from "@/components/NewDot";
import { asHandle, firstName, handleFrom, IDEAS, leadsTo } from "@/lib/first-steps";
import { messageFor } from "@/lib/messages";
import { useAct } from "@/lib/use-act";
import css from "./welcome.module.css";

type Step = "hello" | "you" | "first" | "next" | "grown" | "join";
const ASKED: Step[] = ["you", "first", "next", "grown"];
const METHODS = { google: { label: "Continue with Google", mark: <GoogleMark />, look: "btn-primary" }, github: { label: "Continue with GitHub", mark: <GitHubMark />, look: "btn-outline" } };
const KEPT = "curio-welcome"; // where it waits while someone is at Google or GitHub, until the tab is closed
const nothing = () => {};

/**
 * What someone who isn't signed in sees first. One brain stays on the page all the way: it starts big, makes room for a name,
 * and then the first two topics fly into it. They sign in at the end, which is when all of it is kept.
 * It starts at "kept" when they come back from that. The app has the same one (mobile/src/app/welcome.tsx).
 */
export function Welcome({ methods, start, name: firstGiven = "", handle: firstHandle = "", tint = null, problem: firstProblem = null }: { methods: string[]; start: "hello" | "join" | "you" | "kept"; name?: string; handle?: string; tint?: string | null; problem?: string | null }) {
  const signedIn = start === "you" || start === "kept";
  const [step, setStep] = useState<Step>(start === "kept" ? "grown" : start);
  const [name, setName] = useState(firstGiven);
  const [typed, setTyped] = useState(firstHandle || null); // the username, once it is not the one made from the name
  const handle = typed ?? handleFrom(name);
  const [words, setWords] = useState("");
  const [topics, setTopics] = useState<string[]>([]); // what reached the brain
  const [flying, setFlying] = useState<string | null>(null);
  const [wrong, setWrong] = useState(firstProblem);
  const [returning, setReturning] = useState(start === "kept");
  const act = useAct();
  const busy = act.busy || returning;
  const error = wrong ? messageFor(wrong) : act.error;
  const problem = useUsername(handle);
  const [first, second] = topics;
  const resting = flying !== null || (step === "first" && topics.length > 0) || (step === "next" && topics.length > 1);
  const steps: Step[] = signedIn ? ASKED : [...ASKED, "join"];
  const suggestions = step === "first" ? IDEAS : step === "next" ? leadsTo(first) : [];

  const heading = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const seen = useRef(step);
  useEffect(() => {
    if (seen.current !== step) (field.current ?? heading.current)?.focus({ preventScroll: true });
    seen.current = step;
  }, [step]);

  function go(next: Step) {
    setWrong(null);
    setWords("");
    setStep(next);
  }
  function land() {
    if (!flying) return;
    setTopics([...topics, flying]);
    setFlying(null);
    setTimeout(() => go(step === "first" ? "next" : "grown"), 900); // time to see it arrive
  }
  /** Keeps everything that was entered, and opens the brain. */
  const open = (entered = { name, handle, topics }) =>
    act.run(async () => {
      const problem = await keep(entered);
      if (["name", "handle", "handle-taken"].includes(problem)) {
        go("you"); // such as when someone else was faster
        setWrong(problem);
        return null;
      }
      return problem;
    });
  const leave = (method: string) =>
    act.run(async () => {
      setWrong(null);
      const entered = name.trim() !== "" || topics.length > 0;
      if (entered) sessionStorage.setItem(KEPT, JSON.stringify({ name, handle, topics }));
      await join(method, entered);
      return null;
    });

  const comeBack = useEffectEvent(() => {
    const kept = sessionStorage.getItem(KEPT);
    if (!kept) return location.replace("/welcome"); // opened some other way
    sessionStorage.removeItem(KEPT);
    const entered = JSON.parse(kept) as { name: string; handle: string; topics: string[] };
    setName(entered.name);
    setTyped(entered.handle);
    setTopics(entered.topics);
    setReturning(false);
    open(entered);
  });
  const back = useRef(false);
  useEffect(() => {
    if (start !== "kept" || back.current) return;
    back.current = true;
    comeBack();
  }, [start]);

  const ready = step === "you" ? name.trim() !== "" && handle !== "" && !problem : step === "first" || step === "next" ? words.trim() !== "" : true;
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready || busy || resting) return;
    if (step === "hello") return go("you");
    if (step === "you") return signedIn && first ? open() : go(first ? "grown" : "first");
    if (step === "grown") return signedIn ? open() : go("join");
    if (first?.toLowerCase() === words.trim().toLowerCase()) return setWrong("same-topic");
    setWrong(null);
    setFlying(words.trim());
  }
  // Only what was not one of the ideas has nothing to suggest, so that can be left open.
  const skip = resting ? null : step === "first" ? () => (signedIn ? open() : go("join")) : step === "next" && suggestions.length === 0 ? () => go("grown") : null;
  const goBack = busy || resting ? null : step === "you" && !signedIn ? () => go("hello") : step === "first" ? () => go("you") : step === "join" ? () => go(first ? "grown" : name ? "first" : "hello") : null;

  return (
    <div className="flex min-h-dvh items-center justify-center overflow-x-clip">
      <main className="relative flex min-h-[min(100dvh,860px)] w-full max-w-[480px] flex-col px-6 pt-2 pb-4">
        <Stage look={flying || first ? "around" : step === "hello" || step === "join" ? "big" : "small"} step={step} topics={topics} flying={flying} tint={tint} onLand={land} />
        <div className="relative z-[1] flex h-12 flex-none items-center gap-1">
          {goBack && (
            <button type="button" aria-label="Back" onClick={goBack} className={`-ml-3 flex size-11 cursor-pointer items-center justify-center rounded-full text-soft hover:text-ink ${css.soft}`}>
              <ChevronLeft aria-hidden="true" size={26} />
            </button>
          )}
          {steps.includes(step) && (name !== "" || step !== "join") && (
            <ol aria-label={`Step ${steps.indexOf(step) + 1} of ${steps.length}`} className={`flex gap-[7px] ${css.soft}`}>
              {steps.map((one, i) => (
                <li key={one} aria-hidden="true" className={`h-[7px] rounded-full transition-all duration-500 ${one === step ? "w-6" : "w-[7px]"} ${i <= steps.indexOf(step) ? "bg-accent" : "bg-chip"}`} />
              ))}
            </ol>
          )}
        </div>
        {step === "hello" && (
          <div className={`relative z-[1] flex flex-none flex-col gap-1.5 ${css.step}`}>
            <h1 className="display flex items-center gap-3.5 text-[76px] leading-[88px]">
              <Logo className="h-[58px] text-accent" />
              Curio
            </h1>
            <p className="text-lg leading-6 text-soft">Make curiosity visible, interconnected and reusable.</p>
          </div>
        )}
        {/* The brain goes where this leaves room for it. */}
        <div data-slot className="pointer-events-none my-2 min-h-[170px] flex-1" />
        <form onSubmit={submit} className={`relative z-[1] flex flex-none flex-col ${css.fade} ${resting ? "pointer-events-none opacity-0" : ""}`}>
          {step !== "hello" && (
            <div key={step} className={`flex flex-col gap-5 pb-5 ${css.step}`}>
              {step === "you" && (
                <>
                  <h1 className="sr-only">Your name and username</h1>
                  <label className="flex flex-col gap-2">
                    <span className="label">Name</span>
                    <input ref={field} className="field" maxLength={50} autoComplete="name" autoCorrect="off" spellCheck={false} value={name} onChange={(event) => setName(event.target.value)} />
                  </label>
                  <label className="flex flex-col gap-2">
                    <span className="label">Username</span>
                    <input className="field" placeholder="Such as maya_r" maxLength={20} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} aria-describedby="username-is" value={handle} onChange={(event) => setTyped(asHandle(event.target.value))} />
                    <span id="username-is" role="status" className={`flex min-h-5 items-center gap-1.5 text-[13px] ${problem ? "text-personal" : "text-muted"}`}>
                      {problem ? messageFor(problem) : problem === null ? (
                        <>
                          <Check aria-hidden="true" size={15} className="text-accent" />@{handle} is free
                        </>
                      ) : "Your brain stays private until you choose to share it."}
                    </span>
                  </label>
                </>
              )}
              {step === "first" && <Words ref={heading} title={firstName(name) ? `What are you curious about, ${firstName(name)}?` : "What are you curious about?"}>Anything you’ve been meaning to look into, big or small.</Words>}
              {step === "next" && <Words ref={heading} title="One thing leads to another">What does “{first}” make you wonder about?</Words>}
              {(step === "first" || step === "next") && <input ref={field} className="field" aria-label={step === "first" ? "What are you curious about?" : "What does it make you wonder about?"} placeholder={step === "first" ? "A topic or a question" : "The next question"} maxLength={200} value={words} onChange={(event) => setWords(event.target.value)} />}
              {suggestions.length > 0 && (
                <div aria-label="Ideas" role="group" className="flex flex-wrap gap-2">
                  {suggestions.map((idea) => (
                    <button key={idea} type="button" onClick={() => setWords(idea)} className="min-h-10 cursor-pointer rounded-full bg-raised px-4 text-sm text-soft hover:bg-chip">
                      {idea}
                    </button>
                  ))}
                </div>
              )}
              {step === "grown" && (
                <Words ref={heading} title={second ? "That’s how it grows" : "Your brain has begun"}>
                  {second && <>“{first}” led you to “{second}”, and your brain remembers the way.<br /></>}
                  When something makes you curious, press + and add it.
                </Words>
              )}
              {step === "join" && (name ? <Words ref={heading} title="Keep your brain">Connect an account, and it’s there on your phone and on the web.</Words> : <Words ref={heading} title="Welcome back">Use the account you signed in with before.</Words>)}
            </div>
          )}
          {error && <p role="alert" className="notice mb-3">{error}</p>}
          {step === "join" ? (
            <div className={`flex flex-col gap-3 ${css.step}`}>
              {methods.length === 0 && <p className="notice">Sign-in is not set up yet. Add the AUTH_ variables from .env.example.</p>}
              {Object.entries(METHODS).map(([id, { label, mark, look }]) => methods.includes(id) && (
                <button key={id} type="button" disabled={busy} onClick={() => leave(id)} className={`btn min-h-[54px] w-full text-base ${look}`}>
                  {mark}
                  {label}
                </button>
              ))}
              <p className="text-center text-[13px] leading-5 text-muted">
                By continuing, you agree to the <Link href="/terms" className="text-accent underline">terms</Link> and the <Link href="/privacy" className="text-accent underline">privacy policy</Link>.
              </p>
            </div>
          ) : (
            <>
              <button type="submit" disabled={busy || !ready} className="btn btn-primary min-h-[54px] text-base">
                {step === "first" || step === "next" ? "Add it to my brain" : step === "grown" && signedIn ? "Open my brain" : "Continue"}
              </button>
              {/* This room is always kept, so the button above stays where it is. */}
              <div className="flex h-12 items-center justify-center">
                {step === "hello" && <Below onClick={() => go("join")}>I already have an account</Below>}
                {skip && <Below disabled={busy} onClick={skip}>Skip</Below>}
              </div>
            </>
          )}
        </form>
      </main>
    </div>
  );
}

/** A second choice under the big button: only words. */
function Below({ children, disabled, onClick }: { children: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`btn text-muted hover:text-ink ${css.soft}`}>
      {children}
    </button>
  );
}

function Words({ title, children, ref }: { title: string; children: ReactNode; ref: React.Ref<HTMLHeadingElement> }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 ref={ref} tabIndex={-1} className="display text-[36px] leading-[41px] break-words outline-none">{title}</h1>
      <p className="text-base leading-6 break-words text-soft">{children}</p>
    </div>
  );
}

const HIGH = 300;
const MIDDLE = 0.56; // where the middle of the brain is, from the top
const LOWER = 30; // once there is something around it, the brain makes room
const TALL = 0.86; // how high the brain is for its width
const FULL = 420;

/** The brain with what was added around it. It is always the same one, and glides to each new place and size. */
function Stage({ look, step, topics, flying, tint, onLand }: { look: "big" | "small" | "around"; step: Step; topics: string[]; flying: string | null; tint: string | null; onLand: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [slot, setSlot] = useState<{ middle: number; height: number; width: number } | null>(null); // the room left for it
  const [glides, setGlides] = useState(false); // not to its first place
  useEffect(() => {
    const room = box.current?.parentElement?.querySelector<HTMLElement>("[data-slot]");
    if (!room) return;
    const measure = new ResizeObserver(() => setSlot({ middle: room.offsetTop + room.offsetHeight / 2, height: room.offsetHeight, width: room.offsetWidth }));
    measure.observe(room);
    const ready = setTimeout(() => setGlides(true), 300);
    return () => {
      measure.disconnect();
      clearTimeout(ready);
    };
  }, [step]);
  const big = look === "big";
  const wide = !slot ? FULL : big ? Math.min(FULL, slot.width + 16, slot.height / TALL) : look === "small" ? 250 : 180;
  const [first, second] = topics;
  return (
    <div
      ref={box}
      data-glides={glides || undefined}
      className={`absolute inset-x-6 top-0 mx-auto h-[300px] max-w-[400px] ${css.stage}`}
      style={slot ? { transform: `translateY(${slot.middle - HIGH / 2}px) scale(${big ? 1 : Math.min(1, slot.height / HIGH)})` } : { visibility: "hidden" }}
    >
      <div className={`absolute left-1/2 ${css.brain}`} style={{ width: FULL, marginLeft: -FULL / 2, top: MIDDLE * HIGH - (FULL * TALL) / 2, transform: `translateY(${big ? HIGH / 2 - MIDDLE * HIGH : look === "small" ? 0 : LOWER}px) scale(${wide / FULL})` }}>
        <Brain width={FULL} height={FULL * TALL} tint={tint} landed={topics.length} facing={null} onTap={nothing} onTurn={nothing} label="A brain made of dots" />
      </div>
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full text-accent">
        {first && <line x1="24%" y1="13%" x2="42%" y2="46%" className={css.line} />}
        {second && <line x1="24%" y1="13%" x2="76%" y2="25%" className={css.line} />}
      </svg>
      {first && <Pill title={first} className="top-[13%] left-[24%]" />}
      {second && <Pill title={second} className="top-[25%] left-[76%]" />}
      {flying && <NewDot key={flying} onLand={onLand} />}
    </div>
  );
}

function Pill({ title, className }: { title: string; className: string }) {
  return (
    <span className={`pointer-events-none absolute w-[46%] -translate-1/2 text-center ${className}`}>
      <span className={`inline-block max-w-full truncate rounded-[16px] bg-tint px-4 py-2 text-sm font-semibold ${css.pill}`}>{title}</span>
    </span>
  );
}

/** What is wrong with a username: a code, null when it is free, or undefined while that isn't known. */
function useUsername(handle: string) {
  const [known, setKnown] = useState<{ handle: string; problem: string | null } | null>(null);
  useEffect(() => {
    if (!handle) return;
    let old = false;
    const timer = setTimeout(() => {
      checkUsername(handle).then((problem) => !old && setKnown({ handle, problem }), nothing); // saving says it too
    }, 450);
    return () => {
      old = true;
      clearTimeout(timer);
    };
  }, [handle]);
  return known?.handle === handle ? known.problem : undefined;
}
