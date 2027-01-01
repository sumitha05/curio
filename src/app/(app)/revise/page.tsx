import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Cover } from "@/components/Cover";
import { StackPage } from "@/components/StackPage";
import { getRevision } from "@/lib/revision";
import { requireUserId } from "@/lib/user";

const DAY = 24 * 60 * 60 * 1000;

function since(dueAt: Date, now: number) {
  const days = Math.floor((now - dueAt.getTime()) / DAY);
  return days < 1 ? "Ready today" : `Waiting ${days} ${days === 1 ? "day" : "days"}`;
}

/** The topics left to revise, the longest waiting first. */
export default async function RevisePage() {
  const { topics, due } = await getRevision(await requireUserId());
  const waiting = topics.slice(0, due);
  const now = new Date().getTime();
  return (
    <StackPage title="Revise" back="/discoveries">
      {waiting.length === 0 ? (
        <p className="empty">All done. Your topics come back here when it’s time to go over them again.</p>
      ) : (
        <>
          <p className="text-[15px] text-soft">{waiting.length === 1 ? "One topic left. See what you remember about it." : `${waiting.length} topics left. Pick one and see what you remember.`}</p>
          <ul className="flex flex-col gap-3">
            {waiting.map((topic) => (
              <li key={topic.id}>
                <Link href={`/revise/${topic.id}`} transitionTypes={["nav-forward"]} className="flex min-h-21 items-center gap-4 overflow-hidden rounded-[22px] bg-panel pr-3.5 transition-transform duration-200 hover:opacity-85 active:scale-[0.98]">
                  <Cover topic={topic} gap={7} className="size-21 flex-none" />
                  <span className="min-w-0 flex-1 py-2.5">
                    <span className="display line-clamp-2 text-[23px] leading-[27px] break-words">{topic.title}</span>
                    <span className="text-[13px] text-muted">{since(topic.dueAt, now)}</span>
                  </span>
                  <ChevronRight aria-hidden="true" size={20} className="flex-none text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </StackPage>
  );
}
