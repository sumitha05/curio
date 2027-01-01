"use client";

import { Heart, Rabbit } from "lucide-react";
import { useOptimistic, useState } from "react";
import { like, save } from "@/app/people-actions";
import { useAct } from "@/lib/use-act";

/** Likes someone's topic, or saves it for later. */
export function TopicActions({ id, owner, likes, liked, saved: before }: { id: string; owner: string; likes: number; liked: boolean; saved: boolean }) {
  const [shown, show] = useOptimistic(liked); // what was just chosen, until the server agrees
  const [justSaved, setJustSaved] = useState<"new" | "existed" | null>(null);
  const liking = useAct();
  const saving = useAct();
  const saved = before || justSaved !== null;
  const count = likes + (shown === liked ? 0 : shown ? 1 : -1);
  const error = liking.error ?? saving.error;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2.5">
        <button
          type="button"
          aria-label={`${shown ? "Unlike" : "Like"}, ${count} ${count === 1 ? "like" : "likes"}`}
          aria-pressed={shown}
          disabled={liking.busy}
          onClick={() =>
            liking.run(() => {
              show(!liked);
              return like(id, !liked);
            })
          }
          className={`btn min-h-[50px] !opacity-100 ${shown ? "bg-personal-tint text-personal" : "btn-secondary"}`}
        >
          <Heart aria-hidden="true" size={20} fill={shown ? "currentColor" : "none"} />
          {count}
        </button>
        <button
          type="button"
          disabled={saved || saving.busy}
          onClick={() =>
            saving.run(async () => {
              const result = await save(id);
              if ("error" in result) return result.error;
              setJustSaved(result.existed ? "existed" : "new");
              return null;
            })
          }
          className={`btn min-h-[50px] flex-1 ${saved ? "btn-outline !opacity-100" : "btn-primary"}`}
        >
          <Rabbit aria-hidden="true" size={20} />
          {saved ? "Saved for later" : "Save to Rabbit Holes"}
        </button>
      </div>
      <p role="status" className="text-[13px] text-muted empty:hidden">
        {justSaved && (justSaved === "new" ? `It’s in your Rabbit Holes, on Curios and around your brain. ${owner} can see that you saved it.` : "You already have a topic by this name.")}
      </p>
      {error && <p role="alert" className="notice">{error}</p>}
    </div>
  );
}
