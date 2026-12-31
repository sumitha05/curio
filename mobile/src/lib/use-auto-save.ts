import { useCallback, useEffect, useRef, useState } from "react";

// Saves what changes by itself, a moment after the last change. The website and the app each have a copy.

const WAIT = 600;

export type SaveState = "idle" | "saving" | "saved" | "failed";

/** `queue` takes what changed. `flush` sends it now: also what happens when the screen closes. */
export function useAutoSave<T extends object>(send: (change: T) => Promise<unknown>) {
  const [state, setState] = useState<SaveState>("idle");
  const sender = useRef(send);
  const waiting = useRef<T | null>(null);
  const running = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    sender.current = send;
  });

  /** Sends what is waiting, one request at a time, so an older change never lands on top of a newer one. */
  const flush = useCallback((): Promise<void> => {
    clearTimeout(timer.current);
    running.current ??= (async () => {
      while (waiting.current) {
        const change = waiting.current;
        waiting.current = null;
        try {
          await sender.current(change);
          if (!waiting.current) setState("saved");
        } catch {
          waiting.current = { ...change, ...(waiting.current ?? {}) } as T; // kept for the next try
          setState("failed");
          break;
        }
      }
    })().finally(() => {
      running.current = null;
    });
    return running.current;
  }, []);

  const queue = useCallback(
    (change: T) => {
      waiting.current = { ...(waiting.current ?? {}), ...change } as T;
      setState("saving");
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, WAIT);
    },
    [flush],
  );

  useEffect(() => () => void flush(), [flush]);
  return { state, queue, flush };
}
