import type { CSSProperties } from "react";
import { DotArt } from "@/components/Dots";
import { isHex, shine } from "@/lib/color";
import { DOT_SET } from "@/lib/halftone";

export type Shown = { handle: string; avatar: string | null; color?: string | null };

/** Someone's picture: their photo, the dots they chose, or ones made from their handle. It has a ring in the colour they picked for their brain.
 * `preview` is a photo that is not saved yet. */
export function Avatar({ person, size: whole, preview }: { person: Shown; size: number; preview?: string }) {
  const ring = person.color && isHex(person.color) ? person.color : null;
  const line = Math.max(2, Math.round(whole / 24));
  const size = ring ? whole - 4 * line : whole; // the ring, and as much space inside it
  const photo = preview ?? (person.avatar?.startsWith("photo:") ? `/images/people/${person.avatar.slice(6)}` : null);
  const chosen = DOT_SET.find(({ id }) => id === person.avatar);
  const picture = (
    <span className="relative block flex-none overflow-hidden rounded-full bg-tint text-accent" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo ? <img src={photo} alt="" className="size-full object-cover" /> : <DotArt words={chosen?.words ?? (person.handle || "someone")} form={chosen?.form} gap={Math.max(5, size / 11)} />}
    </span>
  );
  if (!ring) return picture;
  // A colour that is hard to see on the page glows a little. That differs between the light page and the dark one.
  const glow = (page: string) => {
    const { glow, lift } = shine(ring, page);
    return lift > 0 ? `0 0 ${3 * line}px ${line / 2}px ${glow}` : "none";
  };
  return (
    <span className="flex flex-none items-center justify-center rounded-full [box-shadow:var(--by-day)] dark:[box-shadow:var(--by-night)]" style={{ width: whole, height: whole, border: `${line}px solid ${ring}`, "--by-day": glow("#f3f4f7"), "--by-night": glow("#0d1017") } as CSSProperties}>
      {picture}
    </span>
  );
}
