import { Avatar } from "@/components/Avatar";
import { StackPage } from "@/components/StackPage";
import { Unblock } from "@/components/Unblock";
import { listBlocked } from "@/lib/people";
import { requireUserId } from "@/lib/user";

export default async function BlockedPage() {
  const people = await listBlocked(await requireUserId());
  return (
    <StackPage title="Blocked people" back="/settings">
      {people.length === 0 && <p className="empty">You haven’t blocked anyone.</p>}
      <ul className="flex flex-col gap-5">
        {people.map((person) => (
          <li key={person.handle} className="flex items-center gap-3.5">
            <Avatar person={person} size={46} />
            <span className="min-w-0 flex-1 truncate text-base font-semibold">{person.name || "Someone"}</span>
            <Unblock handle={person.handle} name={person.name} />
          </li>
        ))}
      </ul>
    </StackPage>
  );
}
