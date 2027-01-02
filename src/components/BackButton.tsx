"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { moveNext } from "./Glide";

/** Goes back to where this page was opened from, or to `href` when it was opened by itself. */
export function BackButton({ href, className = "" }: { href: string; className?: string }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      transitionTypes={["nav-back"]}
      aria-label="Back"
      onClick={(event) => {
        moveNext("nav-back");
        const history = (window as { navigation?: { canGoBack: boolean } }).navigation;
        if (!history?.canGoBack || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        router.back();
      }}
      className={`icon-button ${className}`}
    >
      <ChevronLeft aria-hidden="true" size={26} />
    </Link>
  );
}
