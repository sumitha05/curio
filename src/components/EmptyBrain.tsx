"use client";

import { Plus, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { showSamples } from "@/app/actions";
import { Brain } from "@/components/Brain";

const FIRST = "/capture?first=1"; // Quick Capture, with a word for someone new
const nothing = () => {};

/** The Brain page before there is anything in it. Tapping the brain adds the first thing. */
export function EmptyBrain({ tint }: { tint?: string | null }) {
  const router = useRouter();
  return (
    <div className="flex h-[calc(100dvh-var(--bottom-nav))] flex-col md:h-dvh">
      <div className="flex items-center justify-between px-4 py-2 md:px-6 md:py-4">
        <h1 className="display text-[28px] leading-[34px]">Brain</h1>
        <Link href="/people" transitionTypes={["nav-forward"]} aria-label="Visit other brains" className="icon-button">
          <Users aria-hidden="true" size={23} />
        </Link>
      </div>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-8 overflow-y-auto p-6 pb-16">
        <Brain width={320} height={284} tint={tint} label="Add your first topic" onTap={() => router.push(FIRST)} onTurn={nothing} facing={null} />
        <div className="flex max-w-sm flex-col items-center gap-3 text-center">
          <h2 className="display text-[30px] leading-[36px]">You haven’t added anything yet</h2>
          <p className="text-soft">Tap the brain, or start here. What you find will appear around it.</p>
          <Link href={FIRST} className="btn btn-primary mt-2">
            <Plus aria-hidden="true" size={18} />
            Quick Capture
          </Link>
          <form action={showSamples}>
            <button type="submit" className="min-h-11 cursor-pointer px-3 text-sm font-semibold text-accent">
              Show me an example
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
