"use client";

import { useRef, useState, useTransition } from "react";
import { deleteImage, uploadImage } from "@/app/actions";

const MAX_SIDE = 1600;
const ERRORS: Record<string, string> = {
  "image-limit": "A concept can have up to 12 images.",
  "image-invalid": "That image couldn’t be used. Try a different one.",
  "not-found": "This concept no longer exists.",
};

/** Shrinks a picture and turns it into a JPEG, which also drops details like where it was taken. */
async function toJpeg(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff"; // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.75).split(",")[1];
}

export function ConceptImages({ conceptId, conceptTitle, images }: { conceptId: string; conceptTitle: string; images: { id: string }[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function add(files: File[]) {
    setError(null);
    start(async () => {
      for (const file of files) {
        let problem: string | null;
        try {
          problem = await uploadImage(conceptId, await toJpeg(file));
        } catch {
          problem = "image-invalid";
        }
        if (problem) return setError(ERRORS[problem] ?? ERRORS["image-invalid"]);
      }
    });
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="eyebrow">Images</h2>
      {error && (
        <p role="alert" className="rounded-[4px] bg-raised px-4 py-3 text-white">
          {error}
        </p>
      )}
      {images.length > 0 && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3">
          {images.map((image, index) => (
            <li key={image.id} className="flex flex-col gap-1">
              <a href={`/images/${image.id}`} target="_blank" rel="noreferrer">
                {/* Private pictures are served by our own route, so the image optimizer can't fetch them. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/${image.id}`} alt={`${conceptTitle}, image ${index + 1}`} loading="lazy" className="aspect-square w-full rounded-[10px] bg-panel object-cover" />
              </a>
              <button type="button" disabled={busy} onClick={() => confirm("Remove this image?") && start(() => deleteImage(image.id, conceptId))} className="min-h-11 cursor-pointer text-left text-muted hover:text-white">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        aria-label="Add images"
        onChange={(event) => {
          add([...(event.target.files ?? [])]);
          event.target.value = "";
        }}
      />
      <div>
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn btn-secondary">
          {busy ? "Working…" : "Add images"}
        </button>
      </div>
    </section>
  );
}
