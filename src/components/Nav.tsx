"use client";

import { Compass, Library, Lightbulb, Orbit, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const items = [
  { href: "/universe", label: "Universe", Icon: Orbit },
  { href: "/discoveries", label: "Discoveries", Icon: Compass },
  { href: "/concepts", label: "Concepts", Icon: Lightbulb },
  { href: "/sources", label: "Sources", Icon: Library },
];

export function Sidebar() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="hidden w-60 flex-none flex-col gap-6 border-r border-line px-4 py-6 md:sticky md:top-0 md:flex md:h-dvh">
      <Link href="/concepts" className="display flex items-center gap-3 px-2 text-[25px]">
        <Logo className="h-7" />
        Curio
      </Link>
      <Link href="/capture" className="btn btn-primary">
        <Plus aria-hidden="true" size={18} />
        Quick Capture
      </Link>
      <div className="flex flex-col gap-1">
        {items.map((item) => {
          const active = path.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-full px-4 ${active ? "bg-fill font-semibold text-on-fill" : "text-muted hover:text-ink"}`}
            >
              <item.Icon aria-hidden="true" size={18} />
              {item.label}
            </Link>
          );
        })}
      </div>
      <ThemeToggle labelled className="mt-auto flex min-h-11 px-4" />
    </nav>
  );
}

export function BottomNav() {
  const path = usePathname();
  const tab = ({ href, label, Icon }: (typeof items)[number]) => {
    const active = path.startsWith(href);
    return (
      <Link
        key={href}
        href={href}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        className={`flex h-[50px] min-w-0 items-center justify-center gap-1.5 rounded-full text-[13px] ${active ? "flex-[2.6] bg-fill font-semibold text-on-fill" : "flex-1 text-accent"}`}
      >
        <Icon aria-hidden="true" size={22} strokeWidth={1.75} className="flex-none" />
        {active && <span className="truncate">{label}</span>}
      </Link>
    );
  };
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-4 bottom-[calc(0.875rem+env(safe-area-inset-bottom,0px))] z-30 flex h-[68px] items-center rounded-full border border-accent bg-bg px-2 md:hidden"
    >
      {items.slice(0, 2).map(tab)}
      <Link
        href="/capture"
        aria-label="Quick Capture"
        aria-current={path.startsWith("/capture") ? "page" : undefined}
        className="mx-0.5 flex size-[50px] flex-none items-center justify-center rounded-full border border-accent bg-panel text-accent active:bg-chip"
      >
        <Plus aria-hidden="true" size={26} />
      </Link>
      {items.slice(2).map(tab)}
    </nav>
  );
}
