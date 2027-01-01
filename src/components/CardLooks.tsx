"use client";

import { Check, Download, Share2 } from "lucide-react";
import { type RefObject, useState, useSyncExternalStore } from "react";
import { type CardStyle, canShareFiles, sharePicture } from "@/lib/share-card";

/** Chooses the look of a picture to share. */
export function CardLooks({ looks, look, onLook }: { looks: CardStyle[]; look: CardStyle; onLook: (id: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Look" className="flex justify-center gap-4">
      {looks.map((one) => (
        <button key={one.id} type="button" role="radio" aria-checked={one.id === look.id} aria-label={one.name} title={one.name} onClick={() => onLook(one.id)} className={`flex size-[46px] cursor-pointer items-center justify-center rounded-full border-2 ${one.id === look.id ? "border-accent" : "border-line"}`} style={{ backgroundColor: one.back, color: one.ink }}>
          {one.id === look.id && <Check aria-hidden="true" size={20} />}
        </button>
      ))}
    </div>
  );
}

const never = () => () => {};

/** Shares the picture on a phone, and saves it on a computer. */
export function SharePicture({ card, name, className = "btn-primary" }: { card: RefObject<HTMLCanvasElement | null>; name: string; className?: string }) {
  const shares = useSyncExternalStore(never, () => canShareFiles(), () => false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function share() {
    if (!card.current) return;
    setBusy(true);
    setFailed(false);
    await sharePicture(card.current, name).catch(() => setFailed(true));
    setBusy(false);
  }
  const Icon = shares ? Share2 : Download;
  return (
    <>
      {failed && <p role="alert" className="notice">The picture couldn’t be made. Please try again.</p>}
      <button type="button" disabled={busy} onClick={share} className={`btn min-h-12 ${className}`}>
        <Icon aria-hidden="true" size={18} />
        {shares ? "Share picture" : "Save picture"}
      </button>
    </>
  );
}
