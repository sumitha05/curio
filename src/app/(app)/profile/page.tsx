import { Bell, CalendarDays, ChartNoAxesColumn, ChevronRight, Eye, HeartHandshake, Settings } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar } from "@/components/Avatar";
import { PageTransition } from "@/components/PageTransition";
import { getMe } from "@/lib/people";
import { dayOf, getProgress } from "@/lib/progress";
import { supportLinks } from "@/lib/support";
import { requireUserId } from "@/lib/user";
import { getZone } from "@/lib/zone";

type Me = Awaited<ReturnType<typeof getMe>>;
type Progress = Awaited<ReturnType<typeof getProgress>>;

export default async function ProfilePage() {
  const userId = await requireUserId();
  const zone = await getZone();
  const [me, progress] = await Promise.all([getMe(userId), getProgress(userId, zone)]);
  const support = supportLinks();
  return (
    <PageTransition>
      <div className="mx-auto flex max-w-2xl flex-col gap-11 p-5 md:px-8 md:py-10">
        <div className="flex flex-col gap-2">
          <div className="-mr-2.5 flex justify-end">
            <Link href="/activity" transitionTypes={["nav-forward"]} aria-label={me.unseen ? `Notifications, ${me.unseen} new` : "Notifications"} className="icon-button relative">
              <Bell aria-hidden="true" size={24} />
              {me.unseen > 0 && <span aria-hidden="true" className="absolute top-0.5 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-personal px-1.5 text-xs font-semibold text-personal-tint">{me.unseen > 99 ? "99+" : me.unseen}</span>}
            </Link>
            <Link href="/settings" transitionTypes={["nav-forward"]} aria-label="Settings" className="icon-button">
              <Settings aria-hidden="true" size={24} />
            </Link>
          </div>
          <Who me={me} topics={progress.topics} />
        </div>

        <nav aria-label="Your brain" className="rounded-[26px] bg-panel py-2.5">
          <Item href={me.isPublic && me.handle ? `/u/${me.handle}` : "/profile/edit"} icon={<Eye size={23} />} title={me.isPublic ? "See your brain as others do" : "Share your brain"} value={me.isPublic ? "" : "Private"} />
          <Item href="/recaps" icon={<CalendarDays size={23} />} title="Recaps" />
          <Item href="/profile/color" icon={<span className="size-[23px] rounded-full border border-line bg-fill dark:bg-on-fill" style={me.brainColor ? { backgroundColor: me.brainColor } : undefined} />} title="Brain colour" />
          <Item href="/insights" icon={<ChartNoAxesColumn size={23} />} title="Insights" />
          {(support.support || support.source) && <Item href="/support" icon={<HeartHandshake size={23} />} title="Support Curio" />}
        </nav>

        <Grown progress={progress} zone={zone} />
        <Streak days={progress.streak} week={progress.week} zone={zone} />
      </div>
    </PageTransition>
  );
}

/** Who you are, in the middle of the page. */
function Who({ me, topics }: { me: Me; topics: number }) {
  const numbers = [[topics, "topic"], [me.followers, "follower"], [me.likes, "like"]] as const;
  return (
    <div className="flex flex-col items-center gap-5">
      <Avatar person={{ handle: me.handle ?? "", avatar: me.avatar, color: me.brainColor }} size={116} />
      <div className="flex max-w-full flex-col items-center text-center">
        <h1 className="display max-w-full text-[38px] leading-[44px] break-words">{me.name || "Who are you?"}</h1>
        <p className="text-base text-muted">{me.handle ? `@${me.handle}` : "Add your name and a username"}</p>
        {me.bio && <p className="max-w-[320px] pt-2.5 text-[15px] leading-[23px] break-words text-soft">{me.bio}</p>}
      </div>
      <dl className="flex w-full max-w-md">
        {numbers.map(([count, name]) => (
          <div key={name} className="flex flex-1 flex-col-reverse items-center">
            <dt className="text-[13px] text-muted">{count === 1 ? name : `${name}s`}</dt>
            <dd className="display text-[30px] leading-[36px]">{count}</dd>
          </div>
        ))}
      </dl>
      <Link href="/profile/edit" transitionTypes={["nav-forward"]} className="btn btn-outline min-h-12 min-w-48">
        {me.name && me.handle ? "Edit profile" : "Set up your profile"}
      </Link>
    </div>
  );
}

function Item({ href, icon, title, value }: { href: string; icon: ReactNode; title: string; value?: string }) {
  return (
    <Link href={href} transitionTypes={["nav-forward"]} className="flex min-h-[62px] items-center gap-[18px] px-5 text-[17px] hover:opacity-75">
      <span aria-hidden="true" className="flex flex-none text-accent">{icon}</span>
      <span className="flex-1">{title}</span>
      {value && <span className="text-sm text-muted">{value}</span>}
      <ChevronRight aria-hidden="true" size={20} className="text-muted" />
    </Link>
  );
}

const ROWS = 9;

/** How many topics there are, and how that came about: a column of dots for each step since the first one, as high as the topics there were. */
function Grown({ progress: { topics, connections, notes, images, growth, since, recent }, zone }: { progress: Progress; zone: string }) {
  const most = Math.max(1, ...growth);
  const start = new Date(since).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: zone });
  return (
    <section className="flex flex-col gap-3">
      <svg role="img" aria-label={`${topics} topics since ${start}`} viewBox={`0 0 ${growth.length} ${ROWS}`} className="w-full">
        {growth.flatMap((count, week) => {
          const high = count === 0 ? 0 : Math.max(1, Math.round((count / most) * ROWS));
          return Array.from({ length: ROWS }, (_, row) => {
            const on = row < high;
            return <circle key={`${week}-${row}`} cx={week + 0.5} cy={ROWS - row - 0.5} r={on ? (0.24 + (0.16 * (row + 1)) / high).toFixed(3) : 0.09} className={on ? "fill-accent" : "fill-line"} opacity={(on ? 0.45 + (0.55 * (week + 1)) / growth.length : 0.6).toFixed(2)} />;
          });
        })}
      </svg>
      <div>
        <h2 className="display text-[46px] leading-[52px]">{topics === 1 ? "1 topic" : `${topics} topics`}</h2>
        <p className="text-base text-soft">{topics === 0 ? "Press + to add the first thing you find." : `Growing since ${start}, ${recent === 0 ? "with nothing new this week" : `with ${recent} new this week`}.`}</p>
      </div>
      <p className="flex flex-wrap gap-x-6 text-[15px] text-muted">
        {([[connections, "connection"], [notes, "note"], [images, "image"]] as const).map(([count, name]) => (
          <span key={name}>
            <b className="font-semibold text-ink">{count}</b> {name}
            {count === 1 ? "" : "s"}
          </span>
        ))}
      </p>
    </section>
  );
}

/** The days in a row something was added, with a dot for each of the last seven. */
function Streak({ days, week, zone }: { days: number; week: boolean[]; zone: string }) {
  const today = Date.parse(dayOf(new Date(), zone));
  const day = (ago: number) => new Date(today - ago * 86_400_000);
  return (
    <section className="flex flex-col gap-3.5">
      <div>
        <h2 className="display text-[27px] leading-[34px]">{days === 0 ? "No streak yet" : days === 1 ? "1 day in a row" : `${days} days in a row`}</h2>
        {!week[6] && <p className="text-[15px] text-muted">{days > 0 ? "Add something today to keep it going." : "Add something today to start one."}</p>}
      </div>
      <ol className="flex justify-between">
        {week.map((on, i) => (
          <li key={i} className="flex flex-col items-center gap-1.5">
            <span className="flex size-[30px] items-center justify-center">
              <span className={`rounded-full ${on ? "size-[26px] bg-accent shadow-[0_0_12px_color-mix(in_srgb,var(--accent)_40%,transparent)]" : "size-[9px] bg-line"}`} />
            </span>
            <span aria-hidden="true" className={`text-xs ${i === 6 ? "font-semibold" : "text-muted"}`}>{day(6 - i).toLocaleDateString("en", { weekday: "narrow", timeZone: "UTC" })}</span>
            <span className="sr-only">{`${day(6 - i).toLocaleDateString("en", { weekday: "long", timeZone: "UTC" })}: ${on ? "something added" : "nothing added"}`}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
