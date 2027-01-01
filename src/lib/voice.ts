"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { join } from "@/lib/spoken";

// The part of the browsers' speech recognition that is used here. TypeScript doesn't know it yet.
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type Maker = new () => Recognition;
const maker = () => {
  const { SpeechRecognition, webkitSpeechRecognition } = window as unknown as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker };
  return SpeechRecognition ?? webkitSpeechRecognition;
};
const never = () => () => {};

const PROBLEMS: Record<string, string> = {
  "not-allowed": "Curio isn’t allowed to use the microphone. You can change that in your browser’s settings for this site.",
  "service-not-allowed": "Speech recognition is turned off in this browser.",
  "audio-capture": "No microphone was found.",
  network: "This browser couldn’t reach its speech recognition. Try again, or use another browser.",
  "language-not-supported": "This browser can’t turn speech into words in its language.",
  "no-speech": "Nothing was heard. Press the microphone to try again.",
};

/**
 * Turns speech into words with the browser's own speech recognition, which some browsers don't have (`available`).
 * `onWords` gets everything said since it started, each time there is more. `onEnd` gets it once more when it stops, unless it was cancelled.
 */
export function useVoice({ onWords, onEnd }: { onWords?: (words: string) => void; onEnd: (words: string, beforePause: string) => void }) {
  const available = useSyncExternalStore(never, () => Boolean(maker()), () => false);
  const [on, setOn] = useState(false);
  const [words, setWords] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const current = useRef<Recognition | null>(null);
  const latest = useRef("");
  const beforePause = useRef("");
  const calls = useRef({ onWords, onEnd });
  useEffect(() => {
    calls.current = { onWords, onEnd };
  });
  useEffect(() => () => void drop(current), []);

  function start() {
    const Speech = maker();
    if (!Speech || current.current) return;
    const speech = new Speech();
    speech.lang = navigator.language;
    speech.continuous = true;
    speech.interimResults = true;
    speech.onresult = ({ results }) => {
      latest.current = Array.from(results).reduce((all, result) => join(all, result[0].transcript), "");
      if (results[0]?.isFinal) beforePause.current = results[0][0].transcript;
      setWords(latest.current);
      calls.current.onWords?.(latest.current);
    };
    speech.onerror = ({ error }) => {
      if (error !== "aborted" && !(error === "no-speech" && latest.current)) setProblem(PROBLEMS[error] ?? "Curio couldn’t hear that. Try again.");
    };
    speech.onend = () => {
      current.current = null;
      setOn(false);
      calls.current.onEnd(latest.current, beforePause.current);
    };
    latest.current = beforePause.current = "";
    setWords("");
    setProblem(null);
    try {
      speech.start();
    } catch {
      return setProblem("The microphone couldn’t be started.");
    }
    current.current = speech;
    setOn(true);
  }

  /** Stops listening. The last words may still come in before `onEnd`. */
  const stop = () => current.current?.stop();

  /** Stops at once, without `onEnd`, and gives back what was said so far. */
  function cancel() {
    if (!drop(current)) return "";
    setOn(false);
    return latest.current;
  }

  return { available, on, words, problem, start, stop, cancel };
}

function drop(current: { current: Recognition | null }) {
  const speech = current.current;
  if (!speech) return false;
  speech.onresult = speech.onerror = speech.onend = null;
  speech.abort();
  current.current = null;
  return true;
}
