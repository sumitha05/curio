import { Square } from "lucide-react";

const DOTS = Array.from({ length: 28 }, (_, i) => i);

/** Shown while Curio listens: moving dots, and a button to stop. `words` is what was heard so far, where it isn't shown already. */
export function VoiceBar({ words, onStop }: { words?: string; onStop: () => void }) {
  return (
    <div className="flex flex-col gap-2.5">
      {words && <p className="text-sm text-soft">{words}</p>}
      <div className="flex h-14 items-center gap-3.5 rounded-full bg-tint pr-2 pl-5">
        <div role="status" aria-label="Listening" className="flex flex-1 items-center justify-between">
          {DOTS.map((i) => (
            <span key={i} className="voice-dot size-[5px] rounded-full bg-accent" style={{ animationDelay: `${-((i * 7) % 11) * 0.13}s` }} />
          ))}
        </div>
        <button type="button" aria-label="Stop listening" onClick={onStop} className="flex size-10 flex-none cursor-pointer items-center justify-center rounded-full bg-fill text-on-fill hover:opacity-90">
          <Square aria-hidden="true" size={15} fill="currentColor" />
        </button>
      </div>
    </div>
  );
}
