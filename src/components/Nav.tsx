"use client";

import { Compass, Library, Lightbulb, Orbit, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/universe", label: "Universe", Icon: Orbit },
  { href: "/discoveries", label: "Discoveries", Icon: Compass },
  { href: "/concepts", label: "Concepts", Icon: Lightbulb },
  { href: "/sources", label: "Sources", Icon: Library },
];

export function Sidebar() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="hidden w-60 flex-none flex-col gap-6 bg-side px-4 py-6 md:flex">
      <Link href="/concepts" className="display px-2 text-[25px] text-white">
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
              className={`flex min-h-11 items-center gap-3 rounded-[10px] px-3 ${active ? "bg-raised font-semibold text-ink" : "text-muted hover:text-ink"}`}
            >
              <item.Icon aria-hidden="true" size={18} />
              {item.label}
            </Link>
          );
        })}
      </div>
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
        aria-current={active ? "page" : undefined}
        className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] leading-4 ${active ? "font-semibold text-white" : "text-muted"}`}
      >
        <span className={`flex h-7 w-13 items-center justify-center rounded-full ${active ? "bg-chip" : ""}`}>
          <Icon aria-hidden="true" size={21} strokeWidth={active ? 2.25 : 1.75} />
        </span>
        {label}
      </Link>
    );
  };
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 grid h-(--bottom-nav) grid-cols-5 items-start border-t border-raised bg-side px-1 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {items.slice(0, 2).map(tab)}
      <div className="flex h-16 items-center justify-center">
        <Link
          href="/capture"
          aria-label="Quick Capture"
          aria-current={path.startsWith("/capture") ? "page" : undefined}
          className="flex size-12 items-center justify-center rounded-full bg-white text-bg active:bg-soft"
        >
          <Plus aria-hidden="true" size={24} />
        </Link>
      </div>
      {items.slice(2).map(tab)}
    </nav>
  );
}
