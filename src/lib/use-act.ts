"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { messageFor } from "@/lib/messages";

/** Runs a server action that answers with what went wrong, or null. `then` only runs when it worked. */
export function useAct() {
  const [code, setCode] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const run = (work: () => Promise<string | null>, then?: () => void) =>
    start(async () => {
      setCode(null);
      let problem: string | null;
      try {
        problem = await work();
      } catch (error) {
        unstable_rethrow(error); // a redirect is not a problem
        problem = "offline";
      }
      if (problem) setCode(problem);
      else then?.();
    });
  return { busy, code, error: code && messageFor(code), run };
}
