"use client";

import { Brain, CircleUserRound, Compass, Lightbulb, Plus } from "lucide-react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";

const items = [
  { href: "/universe", label: "Brain", labelWidth: 33, iconSpace: 0, Icon: Brain },
  { href: "/discoveries", label: "Curios", labelWidth: 41, iconSpace: 0, Icon: Compass },
  { href: "/concepts", label: "Concepts", labelWidth: 62, iconSpace: 4, Icon: Lightbulb },
  { href: "/profile", label: "Profile", labelWidth: 40, iconSpace: 0, Icon: CircleUserRound },
];
// On phones the active tab wraps its icon and label with the same room on each side, whatever the label.
// The other tabs share what is left. `labelWidth` is the label's width in pixels at the size used there, and
// `iconSpace` the extra blank space left of a narrow icon, which is taken off so every side looks the same.
const ICON = 22;
const LABEL_GAP = 7;
const SIDE = 16;
const activeWidth = (index: number) => SIDE * 2 + ICON + LABEL_GAP + items[index].labelWidth - items[index].iconSpace;
const restWidth = (active: number) => `(100% - ${activeWidth(active)}px) / ${items.length - 1}`;

/** Pages that belong to a tab without being one. */
const HOME: Record<string, string> = { people: "universe", u: "universe", revise: "discoveries", activity: "profile", insights: "profile", recaps: "profile", settings: "profile", support: "profile" };

/** Which tab is lit. It changes as soon as a tab is pressed, without waiting for the page to load. */
function useTabs() {
  // The layout’s own segment, so the tab stays lit while Quick Capture is open over it.
  const segment = useSelectedLayoutSegment();
  const [pressed, setPressed] = useState<{ from: string | null; index: number } | null>(null);
  const current = items.findIndex((item) => item.href === `/${HOME[segment ?? ""] ?? segment}`);
  const active = pressed && pressed.from === segment ? pressed.index : current;
  const link = (index: number) => ({
    href: items[index].href,
    "aria-current": index === active ? ("page" as const) : undefined,
    transitionTypes: [index > current ? "tab-right" : "tab-left"],
    onNavigate: () => setPressed({ from: segment, index }),
  });
  return { active, link, segment };
}

export function Sidebar() {
  const { active, link } = useTabs();
  return (
    <nav aria-label="Main" className="hidden w-60 flex-none flex-col gap-6 bg-panel px-4 py-6 [view-transition-name:sidebar] md:sticky md:top-0 md:flex md:h-dvh">
      <Link {...link(0)} aria-current={undefined} className="display flex items-center gap-3 px-2 text-[25px]">
        <Logo className="h-7" />
        Curio
      </Link>
      <Link href="/capture" className="btn btn-primary">
        <Plus aria-hidden="true" size={18} />
        Quick Capture
      </Link>
      <div className="relative flex flex-col gap-1">
        {active >= 0 && <span aria-hidden="true" className="glide absolute inset-x-0 h-11 rounded-full bg-fill" style={{ top: `${active * 3}rem` }} />}
        {items.map((item, index) => (
          <Link key={item.href} {...link(index)} className={`glide relative flex h-11 items-center gap-3 rounded-full px-4 ${index === active ? "font-semibold text-on-fill" : "text-muted hover:text-ink"}`}>
            <item.Icon aria-hidden="true" size={18} />
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function BottomNav() {
  const { active, link, segment } = useTabs();
  return (
    <div className="fixed inset-x-4 bottom-[calc(0.875rem+env(safe-area-inset-bottom,0px))] z-30 flex items-center gap-2.5 [view-transition-name:tab-bar] md:hidden">
      <nav aria-label="Main" className="h-16 min-w-0 flex-1 rounded-full bg-panel p-1.5 shadow-[0_6px_24px_rgb(0_0_0/0.22)] dark:bg-raised">
        <div className="relative flex h-full items-center">
          {active >= 0 && <span aria-hidden="true" className="glide absolute inset-y-0 rounded-full bg-fill" style={{ left: `calc(${restWidth(active)} * ${active})`, width: activeWidth(active) }} />}
          {items.map(({ label, labelWidth, iconSpace, Icon, href }, index) => {
            const on = index === active;
            return (
              <Link
                key={href}
                {...link(index)}
                aria-label={label}
                style={{ width: active < 0 ? "25%" : on ? activeWidth(index) : `calc(${restWidth(active)})` }}
                className={`glide relative flex h-full min-w-0 items-center justify-center text-[13px] font-semibold ${on ? "text-on-fill" : "text-accent"}`}
              >
                <Icon aria-hidden="true" size={ICON} strokeWidth={1.75} className="glide flex-none" style={{ marginLeft: on ? -iconSpace : 0 }} />
                <span className={`glide overflow-hidden whitespace-nowrap ${on ? "opacity-100" : "opacity-0"}`} style={{ width: on ? LABEL_GAP + labelWidth : 0 }}>
                  <span style={{ paddingLeft: LABEL_GAP }}>{label}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
      <Link
        href="/capture"
        aria-label="Quick Capture"
        aria-current={segment === "capture" ? "page" : undefined}
        className="flex size-16 flex-none items-center justify-center rounded-full bg-fill text-on-fill shadow-[0_6px_24px_rgb(0_0_0/0.22)] transition-transform duration-200 active:scale-92"
      >
        <Plus aria-hidden="true" size={28} />
      </Link>
    </div>
  );
}
