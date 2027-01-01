"use client";

import { Check, Image as ImageIcon, ImagePlus } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { setCover, uploadCover } from "@/app/people-actions";
import type { Values } from "@/components/ConceptEditor";
import { Cover } from "@/components/Cover";
import { Dialog } from "@/components/Sheet";
import { DOT_SET } from "@/lib/halftone";
import { toJpeg } from "@/lib/shrink-image";
import { useAct } from "@/lib/use-act";

/** Chooses the picture at the top of a topic's page, which is also the one on its card. */
export function CoverPicker({ topic, images }: { topic: Values; images: string[] }) {
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const { busy, error, run } = useAct();
  // With nothing chosen it is the newest image, or the pattern when there is none.
  const current = topic.cover ?? topic.image ?? "dots";
  const close = () => setOpen(false);

  const option = (key: string, label: string, size: string, picture: ReactNode) => (
    <button key={key} type="button" role="radio" aria-checked={key === current} aria-label={label} title={label} disabled={busy} onClick={() => run(() => setCover(topic.id, key), close)} className={`relative flex-none cursor-pointer overflow-hidden rounded-[16px] bg-raised transition-transform duration-200 active:scale-[0.97] ${size}`}>
      {picture}
      {key === current && (
        <span aria-hidden="true" className="absolute inset-0 flex items-start justify-end rounded-[16px] border-[3px] border-accent p-1.5">
          <span className="flex size-6 items-center justify-center rounded-full bg-fill text-on-fill">
            <Check size={15} />
          </span>
        </span>
      )}
    </button>
  );
  const pattern = (key: string, label: string, dots: string | null) => option(key, label, "aspect-square", <Cover topic={{ ...topic, image: null, dots }} gap={8} className="size-full" />);

  return (
    <>
      <button type="button" aria-label="Change header image" title="Change header image" onClick={() => setOpen(true)} className="icon-button">
        <ImageIcon aria-hidden="true" size={21} />
      </button>
      {open && (
        <Dialog label="Header image" onClose={close}>
          <div className="flex flex-col gap-5">
            <h2 className="display text-[30px] leading-[38px]">Header image</h2>
            {error && <p role="alert" className="notice">{error}</p>}
            <input
              ref={picker}
              type="file"
              accept="image/*"
              hidden
              aria-label="Photo"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) run(() => toJpeg(file).then((base64) => uploadCover(topic.id, base64), () => "image-invalid"), close);
              }}
            />
            <button type="button" disabled={busy} onClick={() => picker.current?.click()} className="btn btn-outline min-h-[52px]">
              <ImagePlus aria-hidden="true" size={20} />
              Choose a photo
            </button>
            <p role="status" className="text-muted empty:hidden">{busy && "Changing the image…"}</p>
            {images.length > 0 && (
              <section className="flex flex-col gap-2">
                <h3 className="heading">Photos</h3>
                <div role="radiogroup" aria-label="Photos" className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1">
                  {images.map((image, i) =>
                    option(
                      image,
                      `Image ${i + 1}`,
                      "h-27 w-37",
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/images/${image}`} alt="" loading="lazy" className="size-full object-cover" />,
                    ),
                  )}
                </div>
              </section>
            )}
            <section className="flex flex-col gap-2">
              <h3 className="heading">Dots</h3>
              <div role="radiogroup" aria-label="Dots" className="grid grid-cols-3 gap-2.5">
                {pattern("dots", "This topic’s own dots", null)}
                {DOT_SET.map(({ id, name }) => pattern(`dots:${id}`, name, id))}
              </div>
            </section>
          </div>
        </Dialog>
      )}
    </>
  );
}
