"use client";

import { Check, Share2 } from "lucide-react";
import { useEffect, useState } from "react";

/** Shares a link that anyone can open: with the device's own share menu on phones, and by copying it elsewhere. As a `row` it says what it does. */
export function ShareLink({ label, title, path, row }: { label: string; title: string; path: string; row?: boolean }) {
  const [copied, setCopied] = useState<string | null>(null); // what to say after copying
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 2500);
    return () => clearTimeout(timer);
  }, [copied]);
  async function share() {
    const url = `${location.origin}${path}`;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) return void navigator.share({ title, url }).catch(() => {}); // closing the menu is fine
    try {
      await navigator.clipboard.writeText(url);
      setCopied("Link copied");
    } catch {
      prompt("Copy this link", url);
    }
  }
  const icon = copied ? <Check aria-hidden="true" size={21} className="text-accent" /> : <Share2 aria-hidden="true" size={21} className="text-accent" />;
  if (row) {
    return (
      <button type="button" onClick={share} className="row">
        {icon}
        <span role="status" className="text-base font-semibold">{copied ?? label}</span>
      </button>
    );
  }
  return (
    <span className="relative flex">
      <button type="button" aria-label={label} title={label} onClick={share} className="icon-button">
        {icon}
      </button>
      <span role="status" className={copied ? "absolute top-full right-0 z-20 rounded-full bg-fill px-3 py-1.5 text-[13px] whitespace-nowrap text-on-fill" : "sr-only"}>
        {copied}
      </span>
    </span>
  );
}
