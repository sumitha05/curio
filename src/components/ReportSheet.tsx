"use client";

import { useState } from "react";
import { sendReport } from "@/app/people-actions";
import { Dialog } from "@/components/Sheet";
import { useAct } from "@/lib/use-act";

const REASONS = [
  { value: "spam", label: "Spam or advertising" },
  { value: "abuse", label: "Hurtful or threatening" },
  { value: "harmful", label: "Dangerous or illegal" },
  { value: "copied", label: "Copied from someone else" },
  { value: "other", label: "Something else" },
];

export type Reported = { kind: "person" | "topic" | "comment"; target: string };

/** Asks what is wrong with something, and sends it to be looked at. */
export function ReportSheet({ about, onClose }: { about: Reported | null; onClose: () => void }) {
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAct();
  if (!about) return null;
  const close = () => {
    setSent(false);
    onClose();
  };
  return (
    <Dialog label="Report" onClose={close}>
      <div className="flex flex-col gap-4">
        <div className="pr-12">
          <h2 className="display text-[30px] leading-[36px]">{sent ? "Report sent" : "What’s wrong?"}</h2>
          <p role="status" className="text-[15px] leading-[22px] text-soft">{sent ? "Thank you. You can also block someone from their profile, and then you don’t see each other any more." : "They won’t know that you reported this."}</p>
        </div>
        {error && <p role="alert" className="notice">{error}</p>}
        {sent ? (
          <button type="button" onClick={close} className="btn btn-primary min-h-12">
            Done
          </button>
        ) : (
          <div className="flex flex-col gap-2">
            {REASONS.map(({ value, label }) => (
              <button key={value} type="button" disabled={busy} onClick={() => run(() => sendReport(about.kind, about.target, value), () => setSent(true))} className="btn btn-secondary min-h-12">
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </Dialog>
  );
}
