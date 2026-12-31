"use client";

import { type ReactNode, useEffect, useRef, useState, useTransition } from "react";
import { createConcept } from "@/app/actions";

/** Saves a new topic. When one of the same name exists and no type was chosen, it asks whether to merge them. */
export function CreateForm({ children, ...props }: { children: ReactNode; className?: string; "aria-label"?: string }) {
  const [busy, start] = useTransition();
  const [same, setSame] = useState<{ form: FormData; id: string; title: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    first.current?.scrollIntoView({ block: "center" }); // clear of the phone tab bar
  }, [same]);

  const send = (form: FormData) =>
    start(async () => {
      setFailed(false);
      const result = await createConcept(form);
      if (result?.duplicate) setSame({ form, ...result.duplicate });
      else if (result?.error) setFailed(true);
    });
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
