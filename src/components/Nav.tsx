"use client";

import { Brain, CircleUserRound, Compass, Lightbulb, Plus } from "lucide-react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { type CSSProperties, useState } from "react";
import { CurveShade } from "./CurveShade";
import { moveNext } from "./Glide";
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
  const link = (index: number) => {
    // The page comes from the side its tab is on. Back to the tab's own page from one inside it: the half the tab is in.
    const move = (index === current ? index >= items.length / 2 : index > current) ? "tab-right" : "tab-left";
    return {
      href: items[index].href,
      "aria-current": index === active ? ("page" as const) : undefined,
      transitionTypes: [move],
      onNavigate: () => {
        moveNext(move);
        setPressed({ from: segment, index });
      },
    };
  };
  return { active, link, segment };
}

// The sidebar ends in one long curve, and the pages are dots on it, like the ones in Curio's mark. These are their places
// on the curve: 0 is the top of the window and 1 the bottom. Quick Capture is the big one in the middle.
const ON_CURVE = [0.22, 0.36, 0.64, 0.78];
const at = (place: number) => ({ "--at": place }) as CSSProperties;

export function Sidebar() {
  const { active, link, segment } = useTabs();
  const dot = (index: number) => {
    const { href, label, Icon } = items[index];
    const on = index === active;
    return (
      <Link key={href} {...link(index)} style={at(ON_CURVE[index])} className={`on-curve group flex h-12 translate-x-[calc(-100%+23px)] -translate-y-1/2 items-center gap-2.5 rounded-full pl-3 ${on ? "font-semibold text-ink" : "text-muted hover:text-ink"}`}>
        {label}
        <span className={`glide flex size-[46px] items-center justify-center rounded-full ${on ? "text-on-fill" : "bg-raised text-soft group-hover:bg-chip"}`}>
          <Icon aria-hidden="true" size={20} />
        </span>
      </Link>
    );
  };
  return (
    <nav aria-label="Main" className="curve relative z-20 hidden w-(--sidebar) flex-none [view-transition-name:sidebar] md:sticky md:top-0 md:block md:h-dvh">
      <svg aria-hidden="true" viewBox="0 0 164 100" preserveAspectRatio="none" className="absolute inset-y-0 left-0 h-full w-[164px] overflow-visible">
        <CurveShade id="sidebar" />
        <path d="M0 0H60Q268 50 60 100H0Z" fill="url(#sidebar-fill)" />
        <path d="M60 0Q268 50 60 100" fill="none" vectorEffect="non-scaling-stroke" strokeWidth={2} stroke="url(#sidebar-line)" />
      </svg>
      <Link {...link(0)} aria-current={undefined} className="display absolute top-5 left-4 flex flex-col gap-1.5 text-[22px] leading-6">
        <Logo className="h-9 self-start text-accent" />
        Curio
      </Link>
      {active >= 0 && <span aria-hidden="true" style={at(ON_CURVE[active])} className="on-curve on-curve-glide size-[54px] -translate-1/2 rounded-full bg-fill shadow-[0_0_26px_2px_color-mix(in_srgb,var(--fill)_60%,transparent)]" />}
      {[0, 1].map(dot)}
      <Link href="/capture" aria-current={segment === "capture" ? "page" : undefined} style={at(0.5)} className="on-curve group flex h-[68px] translate-x-[calc(-100%+34px)] -translate-y-1/2 items-center gap-2.5 rounded-full pl-2 font-semibold whitespace-nowrap text-ink">
        Quick Capture
        <span className="flex size-[68px] items-center justify-center rounded-full bg-fill text-on-fill shadow-[0_6px_24px_rgb(0_0_0/0.25)] transition-transform duration-200 group-hover:scale-106 group-active:scale-95">
          <Plus aria-hidden="true" size={28} />
        </span>
      </Link>
      {[2, 3].map(dot)}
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
