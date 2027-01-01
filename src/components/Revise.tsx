"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { answerRevision } from "@/app/people-actions";
import type { Connection } from "@/components/Connections";
import { Dialog } from "@/components/Sheet";
import { type Entry, Timeline } from "@/components/Timeline";
import { messageFor } from "@/lib/messages";

type Props = { id: string; title: string; shortDescription: string; timeline: Entry[]; connections: Connection[]; next?: { id: string; title: string } };

export function Revise({ id, title, shortDescription, timeline, connections, next }: Props) {
  const [open, setOpen] = useState(false); // the notes
  const [asking, setAsking] = useState(false); // the sheet with what to do next
  const [problem, setProblem] = useState<string | null>(null);
  const [result, setResult] = useState<{ remembered: boolean; days: number } | null>(null); // once it is revised, with the days until it comes back
  const [busy, start] = useTransition();
  const empty = !shortDescription && timeline.length === 0 && connections.length === 0;

  const answer = (remembered: boolean) =>
    start(async () => {
      setProblem(null);
      try {
        const days = await answerRevision(id, remembered);
        if (days === null) return setProblem(messageFor("not-found"));
        setResult({ remembered, days });
        setAsking(true);
      } catch {
        setProblem(messageFor("offline"));
      }
    });

  const back = result && `It comes back ${result.days === 1 ? "tomorrow" : `in ${result.days} days`}.`;
  const goOn = (look: string) => (
    <Link href={next ? `/revise/${next.id}` : "/discoveries"} replace transitionTypes={[next ? "nav-forward" : "nav-back"]} className={`btn min-h-12 ${look}`}>
      {next ? "Revise the next topic" : "Done"}
    </Link>
  );
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h2 className="display text-[40px] leading-[46px] break-words">{title}</h2>
        <p className="text-[15px] text-soft">{result && !asking ? back : "What do you remember about it? Say it in your own words first."}</p>
      </div>
      {open && !empty && (
        <>
          {shortDescription && <p className="card p-[18px] text-base leading-[26px] break-words whitespace-pre-wrap">{shortDescription}</p>}
          {timeline.length > 0 && <Timeline title={title} entries={timeline} />}
          {connections.length > 0 && (
            <ul className="card flex flex-col gap-3 p-[18px]">
              {connections.map((c) => (
                <li key={c.id} className="text-[15px]">
                  <span className="block text-xs text-muted">{c.outgoing ? `${c.type} →` : `← ${c.type}`}</span>
                  {c.otherTitle}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {problem && <p role="alert" className="notice">{problem}</p>}
      <div className="flex flex-col gap-2.5">
        {result && !asking ? (
          goOn("btn-primary")
        ) : (
          <div className="flex gap-2.5">
            <button type="button" disabled={busy} onClick={() => answer(true)} className="btn btn-primary min-h-12 flex-1">
              I remembered it
            </button>
            <button type="button" disabled={busy} onClick={() => answer(false)} className="btn btn-secondary min-h-12 flex-1">
              Not quite
            </button>
          </div>
        )}
        {!open && !empty && (
          <button type="button" onClick={() => setOpen(true)} className="btn text-accent">
            {result && !asking ? "Open my notes" : "Check my notes first"}
          </button>
        )}
        {open && result && !asking && (
          <Link href={`/concepts/${id}`} transitionTypes={["nav-forward"]} className="btn text-accent">
            Open the topic
          </Link>
        )}
      </div>
      {asking && result && (
        <Dialog label="What next?" onClose={() => setAsking(false)}>
          <div className="flex flex-col gap-4">
            <div className="pr-12">
              <h2 className="display text-[30px] leading-[36px]">{result.remembered ? "Well remembered" : "No problem"}</h2>
              <p role="status" className="text-[15px] text-soft">{result.remembered ? back : `${back} ${empty ? "You haven’t written anything about it yet." : "Do you want to read your notes now?"}`}</p>
            </div>
            {!result.remembered &&
              (empty ? (
                <Link href={`/concepts/${id}`} transitionTypes={["nav-forward"]} className="btn btn-primary min-h-12">
                  Write about it
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAsking(false);
                    setOpen(true);
                  }}
                  className="btn btn-primary min-h-12"
                >
                  Open my notes
                </button>
              ))}
            {goOn(result.remembered ? "btn-primary" : "btn-secondary")}
            {next && <p className="text-center text-[13px] text-muted">Next is {next.title}</p>}
          </div>
        </Dialog>
      )}
    </>
  );
}
