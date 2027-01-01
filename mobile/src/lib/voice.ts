import { type ExpoSpeechRecognitionErrorCode, ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from "expo-speech-recognition";
import { useEffect, useRef, useState } from "react";
import { AppState, Keyboard, Platform } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { join } from "./spoken";
import { tap } from "./touch";

export const LEVELS = 28; // how many moments of loudness are kept, from 0 to 1, the newest last

// Older Android stops at the first pause, so there it is started again until you stop it.
const KEEPS_GOING = Platform.OS !== "android" || Number(Platform.Version) >= 33;
const QUIET: ExpoSpeechRecognitionErrorCode[] = ["aborted", "no-speech", "speech-timeout", "interrupted"];
const PROBLEMS: Partial<Record<ExpoSpeechRecognitionErrorCode, string>> = {
  "not-allowed": "Curio isn’t allowed to use the microphone. You can change that in your phone’s settings.",
  "service-not-allowed": "Your phone’s speech recognition is turned off or missing.",
  "language-not-supported": "Your phone can’t turn speech into words in its language.",
  network: "Speech needs a connection on this phone. Check yours and try again.",
};

/**
 * Turns speech into words with the phone's own speech recognition. `onWords` gets everything said since it started, each time there is more.
 * `onEnd` gets it once more when it stops, unless it was cancelled.
 */
export function useVoice({ onWords, onEnd }: { onWords?: (words: string) => void; onEnd: (words: string, beforePause: string) => void }) {
  const [on, setOn] = useState(false);
  const [words, setWords] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const levels = useSharedValue<number[]>(Array(LEVELS).fill(0));
  const active = useRef(false); // this screen is the one listening
  const wanted = useRef(false); // and hasn't been told to stop
  const listening = useRef(false); // the phone has been asked to listen, so its question about the microphone is over
  const settled = useRef(""); // what won't change any more
  const latest = useRef("");
  const beforePause = useRef("");

  const listen = () =>
    ExpoSpeechRecognitionModule.start({
      lang: Intl.DateTimeFormat().resolvedOptions().locale,
      interimResults: true,
      maxAlternatives: 1,
      continuous: KEEPS_GOING,
      addsPunctuation: true,
      iosTaskHint: "dictation",
      androidAudioFocus: true,
      volumeChangeEventOptions: { enabled: true, intervalMillis: 80 },
    });

  function close() {
    active.current = false;
    wanted.current = false;
    listening.current = false;
    setOn(false);
  }

  async function start() {
    if (active.current) return;
    active.current = true;
    wanted.current = true;
    settled.current = latest.current = beforePause.current = "";
    tap();
    Keyboard.dismiss();
    setProblem(null);
    setWords("");
    levels.set(Array(LEVELS).fill(0));
    try {
      const { granted } = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!granted) {
        close();
        return setProblem(PROBLEMS["not-allowed"]!);
      }
      if (!wanted.current) return close(); // it was closed while the phone asked
      setOn(true);
      listening.current = true;
      listen();
    } catch {
      close();
      setProblem("The microphone couldn’t be started.");
    }
  }

  /** Stops listening. The last words may still come in before `onEnd`. */
  function stop() {
    if (!active.current) return;
    tap();
    wanted.current = false;
    ExpoSpeechRecognitionModule.stop();
  }

  /** Stops at once, without `onEnd`, and gives back what was said so far. */
  function cancel() {
    if (!active.current) return "";
    close();
    ExpoSpeechRecognitionModule.abort();
    return latest.current;
  }

  useSpeechRecognitionEvent("result", ({ results, isFinal }) => {
    if (!active.current) return;
    latest.current = join(settled.current, results[0]?.transcript ?? "");
    if (isFinal) {
      settled.current = latest.current;
      beforePause.current ||= latest.current;
    }
    setWords(latest.current);
    onWords?.(latest.current);
  });
  useSpeechRecognitionEvent("volumechange", ({ value }) => {
    if (active.current) levels.set([...levels.get().slice(1), Math.min(1, Math.max(0, value / 8))]);
  });
  useSpeechRecognitionEvent("error", ({ error }) => {
    if (!active.current) return;
    wanted.current = false;
    if (!QUIET.includes(error)) setProblem(PROBLEMS[error] ?? "Curio couldn’t hear that. Try again.");
    else if (!latest.current && error !== "aborted") setProblem("Nothing was heard. Tap the microphone to try again.");
  });
  useSpeechRecognitionEvent("end", () => {
    if (!active.current) return;
    settled.current = latest.current; // words that were never confirmed are kept too
    if (wanted.current && !KEEPS_GOING) return listen();
    close();
    onEnd(latest.current, beforePause.current);
  });

  // It never listens when Curio is out of sight. Android also calls it that while it asks to use the microphone.
  useEffect(() => {
    const away = AppState.addEventListener("change", (state) => {
      if (state !== "background" || !listening.current) return;
      wanted.current = false;
      ExpoSpeechRecognitionModule.stop();
    });
    return () => {
      away.remove();
      if (active.current) ExpoSpeechRecognitionModule.abort();
      active.current = wanted.current = false;
    };
  }, []);

  return { beforePause: () => beforePause.current, on, words, problem, levels, start, stop, cancel };
}

export type Voice = ReturnType<typeof useVoice>;
