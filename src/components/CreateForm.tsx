"use client";

import { type ReactNode, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createConcept, uploadImage } from "@/app/actions";
import { messageFor } from "@/lib/messages";
import { toJpeg } from "@/lib/shrink-image";

type Saved = { id: string; noteId: string; title: string; href: string };
type Unsent = { saved: Saved; photos: File[]; problem: string };

/** Saves a new topic, with `photos` for its first note. When one of the same name exists and no type was chosen, it asks whether to merge them. */
export function CreateForm({ children, photos = [], ...props }: { children: ReactNode; photos?: File[]; className?: string; "aria-label"?: string }) {
  const [busy, start] = useTransition();
  const [same, setSame] = useState<{ form: FormData; id: string; title: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [unsent, setUnsent] = useState<Unsent | null>(null); // saved, but these photos didn't upload
  const router = useRouter();
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    first.current?.scrollIntoView({ block: "center" }); // clear of the phone tab bar
  }, [same]);

  const send = (form: FormData) =>
    start(async () => {
      setFailed(false);
      if (photos.length > 0) form.set("photos", "1"); // they follow once there is a topic to put them in
      const result = await createConcept(form);
      if (result?.saved) await sendPhotos(result.saved, photos);
      else if (result?.duplicate) setSame({ form, ...result.duplicate });
      else if (result?.error) setFailed(true);
    });
  async function sendPhotos(saved: Saved, waiting: File[]) {
    for (let i = 0; i < waiting.length; i++) {
      const problem = await toJpeg(waiting[i]).then(
        (base64) => uploadImage(saved.id, base64, saved.noteId).catch(() => "offline"),
        () => "image-invalid",
      );
      if (problem) return setUnsent({ saved, photos: waiting.slice(i), problem });
    }
    router.replace(saved.href);
  }

  if (unsent) {
    const { saved, photos: left, problem } = unsent;
    return (
      <div data-unsaved className="flex flex-col gap-4">
        <p role="alert" className="notice">
          “{saved.title}” is saved, but {left.length === 1 ? "one image wasn’t" : `${left.length} images weren’t`} added. {messageFor(problem)}
        </p>
        <button type="button" disabled={busy} onClick={() => start(() => sendPhotos(saved, left))} className="btn btn-primary min-h-12">
          Try the images again
        </button>
        <button type="button" disabled={busy} onClick={() => router.replace(saved.href)} className="btn btn-secondary min-h-12">
          Continue without them
        </button>
      </div>
    );
  }

  function answer(key: string, value: string) {
    if (!same) return;
    same.form.set(key, value);
    setSame(null);
    send(same.form);
  }
  return (
    <form
      {...props}
      aria-busy={busy}
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) send(new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter));
      }}
    >
      {children}
      {failed && (
        <p role="alert" className="notice">
          Add a title first.
        </p>
      )}
      {same && (
        <div role="alertdialog" aria-label="Same name" className="flex flex-col gap-3 rounded-[18px] bg-tint p-4">
          <p>
            You already have “{same.title}”. Merge this into it, or keep both?
          </p>
          <div className="flex flex-wrap gap-2">
            <button ref={first} type="button" onClick={() => answer("conceptId", same.id)} className="btn btn-primary">
              Merge
            </button>
            <button type="button" onClick={() => answer("sameName", "new")} className="btn btn-secondary">
              Keep both
            </button>
            <button type="button" onClick={() => setSame(null)} className="btn cursor-pointer text-muted">
              Cancel
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
