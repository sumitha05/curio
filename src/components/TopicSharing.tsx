"use client";

import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { useOptimistic } from "react";
import { setOnlyMe } from "@/app/people-actions";
import { ShareLink } from "@/components/ShareLink";
import { Switch } from "@/components/Switch";
import { useAct } from "@/lib/use-act";

/** Who can see a topic. `handle` is that of its owner when they share their brain. */
export function TopicSharing({ id, title, isPrivate, handle }: { id: string; title: string; isPrivate: boolean; handle: string | null }) {
  const [hidden, hide] = useOptimistic(isPrivate);
  const { busy, error, run } = useAct();
  return (
    <section className="flex flex-col gap-1.5">
      <h2 className="heading">Sharing</h2>
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-base font-semibold">Only me</p>
          <p className="text-muted">{hidden ? "Nobody else sees this topic." : handle ? "Others can read this topic in your brain." : "Your whole brain is private. This keeps the topic hidden if you share it."}</p>
        </div>
        <Switch
          label="Only me"
          on={hidden}
          disabled={busy}
          onChange={(on) =>
            run(() => {
              hide(on);
              return setOnlyMe(id, on);
            })
          }
        />
      </div>
      {error && <p role="alert" className="notice">{error}</p>}
      {handle && !hidden && (
        <>
          <Link href={`/u/${handle}/${id}`} transitionTypes={["nav-forward"]} className="row">
            <MessageCircle aria-hidden="true" size={21} className="text-accent" />
            <span>
              <span className="block text-base font-semibold">Likes and comments</span>
              <span className="block text-[13px] text-muted">See it the way others do.</span>
            </span>
          </Link>
          <ShareLink row label="Share a link" title={title} path={`/u/${handle}/${id}`} />
        </>
      )}
    </section>
  );
}
