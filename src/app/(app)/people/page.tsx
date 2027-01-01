import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { DayOf } from "@/components/DayOf";
import { PeopleSearch } from "@/components/PeopleSearch";
import { StackPage } from "@/components/StackPage";
import { getMe, getOrbit, listPeople } from "@/lib/people";
import { plural } from "@/lib/recap-words";
import { requireUserId } from "@/lib/user";

/** The people who share their brain. */
export default async function PeoplePage({ searchParams }: PageProps<"/people">) {
  const userId = await requireUserId();
  const { q: asked } = await searchParams;
  const q = typeof asked === "string" ? asked.trim() : "";
  const [people, me, orbit] = await Promise.all([listPeople(userId, q), getMe(userId), getOrbit(userId)]);
  const following = new Set(orbit.people.map((person) => person.handle));
  const others = people.filter((person) => q !== "" || !following.has(person.handle));
  return (
    <StackPage title="Other brains" back="/universe">
      <PeopleSearch initial={q} />
      {!me.isPublic && q === "" && (
        <section className="card flex flex-col gap-3.5 p-[18px]">
          <div>
            <h2 className="display text-2xl">Share your own</h2>
            <p className="text-[15px] leading-[22px] text-soft">Your brain is private. Share it, and others can visit, like and comment on your topics.</p>
          </div>
          <Link href="/profile/edit" transitionTypes={["nav-forward"]} className="btn btn-outline">
            Set up your profile
          </Link>
        </section>
      )}
      {orbit.people.length > 0 && q === "" && (
        <section className="flex flex-col gap-1.5">
          <h2 className="heading">In your orbit</h2>
          <ul className="-mx-5 flex gap-4 overflow-x-auto px-5 py-2.5">
            {orbit.people.map((person) => (
              <li key={person.handle} className="w-19 flex-none">
                <Link href={`/u/${person.handle}`} transitionTypes={["nav-forward"]} className="flex flex-col items-center gap-1.5 text-center hover:opacity-75">
                  <span className={`rounded-full ${person.fresh > 0 ? "shadow-[0_0_16px_3px_color-mix(in_srgb,var(--accent)_63%,transparent)]" : ""}`}>
                    <Avatar person={person} size={64} />
                  </span>
                  <span className={`w-full truncate text-[13px] ${person.fresh ? "font-semibold" : ""}`}>{person.name}</span>
                  <span className={`-mt-1.5 text-xs ${person.fresh ? "text-accent" : "text-muted"}`}>{person.fresh ? `${person.fresh} new` : "Nothing new"}</span>
                </Link>
              </li>
            ))}
          </ul>
          <ul>
            {orbit.latest.slice(0, 5).map((topic) => (
              <li key={topic.id}>
                <Link href={`/u/${topic.by.handle}/${topic.id}`} transitionTypes={["nav-forward"]} className="row !min-h-[54px] !gap-3.5">
                  <Avatar person={topic.by} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{topic.title}</span>
                    <span className="block truncate text-[13px] text-muted">
                      {topic.by.name}, <DayOf at={topic.at} inline />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="flex flex-col gap-1.5">
        {others.length > 0 && <h2 className="heading">{q ? "Found" : "To discover"}</h2>}
        {people.length === 0 && !(q === "" && following.size > 0) && <p className="empty">{q ? "Nobody by that name shares their brain." : "Nobody shares their brain yet. You could be the first."}</p>}
        <ul>
          {others.map((person) => (
            <li key={person.handle}>
              <Link href={`/u/${person.handle}`} transitionTypes={["nav-forward"]} className="row !min-h-21 !gap-3.5">
                <Avatar person={person} size={58} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px] leading-6 font-semibold">{person.name || "Someone"}</span>
                  <span className="block truncate text-[13px] text-muted">@{person.handle}</span>
                  <span className="block truncate text-[13px] text-soft">{`${plural(person.topics, "topic")}, ${plural(person.likes, "like")}`}</span>
                </span>
                <ChevronRight aria-hidden="true" size={20} className="text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </StackPage>
  );
}
