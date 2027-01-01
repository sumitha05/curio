"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Finds people while typing. What is looked for is in the address, so going back keeps it. */
export function PeopleSearch({ initial }: { initial: string }) {
  const router = useRouter();
  const [text, setText] = useState(initial);
  const asked = useRef(initial);
  useEffect(() => {
    const q = text.trim();
    if (q === asked.current) return;
    const timer = setTimeout(() => {
      asked.current = q;
      router.replace(q ? `/people?q=${encodeURIComponent(q)}` : "/people", { scroll: false });
    }, 250);
    return () => clearTimeout(timer);
  }, [text, router]);
  return <input type="search" aria-label="Find people" placeholder="Find someone by name or @username" autoCapitalize="none" autoCorrect="off" value={text} onChange={(event) => setText(event.target.value)} className="field" />;
}
