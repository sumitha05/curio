"use client";

import { SendHorizontal, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { comment, deleteComment } from "@/app/people-actions";
import { Avatar } from "@/components/Avatar";
import { DayOf } from "@/components/DayOf";
import { ReportButton } from "@/components/ReportButton";
import type { getSharedTopic } from "@/lib/people";
import { plural } from "@/lib/recap-words";
import { useAct } from "@/lib/use-act";

type Comment = NonNullable<Awaited<ReturnType<typeof getSharedTopic>>>["comments"][number];

/** What people said about a topic, and a place to add to it. */
export function Comments({ id, comments }: { id: string; comments: Comment[] }) {
  const [text, setText] = useState("");
  const { busy, code, error, run } = useAct();
  const send = () => run(() => comment(id, text), () => setText(""));
  return (
    <section id="comments" className="flex flex-col gap-3.5">
      <h2 className="heading">{comments.length === 0 ? "Comments" : plural(comments.length, "comment")}</h2>
      {comments.length === 0 && <p className="text-[15px] text-muted">No comments yet. Say what you think, or ask something.</p>}
      {comments.map((one) => (
        <article key={one.id} className="flex gap-3">
          {one.by.isPublic ? (
            <Link href={`/u/${one.by.handle}`} aria-label={`Visit ${one.by.name}`} className="self-start hover:opacity-75">
              <Avatar person={one.by} size={36} />
            </Link>
          ) : (
            <Avatar person={one.by} size={36} />
          )}
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2">
              <b className="truncate text-[15px] font-semibold">{one.by.name || "Someone"}</b>
              <span className="flex-none text-xs text-muted">
                <DayOf at={one.at} time />
              </span>
            </p>
            <p className="text-[15px] leading-[22px] break-words whitespace-pre-wrap">{one.body}</p>
          </div>
          <div className="-mt-2.5 -mr-2.5 flex self-start">
            {!one.mine && <ReportButton small label={`Report comment by ${one.by.name}`} about={{ kind: "comment", target: one.id }} />}
            {one.canDelete && (
              <button type="button" aria-label={`Delete comment by ${one.by.name}`} title="Delete" disabled={busy} onClick={() => confirm("Delete this comment?") && run(() => deleteComment(one.id))} className="icon-button !text-muted">
                <Trash2 aria-hidden="true" size={16} />
              </button>
            )}
          </div>
        </article>
      ))}
      {error && <p role="alert" className="notice">{error}</p>}
      {code === "profile-needed" && (
        <Link href="/profile/edit" transitionTypes={["nav-forward"]} className="btn btn-outline">
          Set up your profile
        </Link>
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim() && !busy) send();
        }}
      >
        <textarea rows={1} maxLength={1000} aria-label="Comment" placeholder="Write a comment" value={text} onChange={(event) => setText(event.target.value)} className="field field-sizing-content max-h-36 !min-h-[50px] resize-none py-[15px]" />
        <button type="submit" aria-label="Send comment" disabled={busy || !text.trim()} className="btn btn-primary size-[50px] flex-none !px-0">
          <SendHorizontal aria-hidden="true" size={20} />
        </button>
      </form>
    </section>
  );
}
