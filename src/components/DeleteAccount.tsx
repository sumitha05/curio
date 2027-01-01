"use client";

import { useState } from "react";
import { deleteAccount } from "@/app/people-actions";
import { Dialog } from "@/components/Sheet";
import { useAct } from "@/lib/use-act";

/** Deletes everything, after asking once more. */
export function DeleteAccount() {
  const [asking, setAsking] = useState(false);
  const { busy, error, run } = useAct();
  return (
    <>
      <button type="button" onClick={() => setAsking(true)} className="btn text-muted hover:text-accent">
        Delete account
      </button>
      {asking && (
        <Dialog label="Delete your account?" onClose={() => setAsking(false)}>
          <div className="flex flex-col gap-4">
            <h2 className="display pr-12 text-[30px] leading-[36px]">Delete your account?</h2>
            <p className="text-[15px] leading-[22px] text-soft">All your topics, notes, photos, likes and comments are deleted. This can’t be undone.</p>
            {error && <p role="alert" className="notice">{error}</p>}
            <button type="button" disabled={busy} onClick={() => run(() => deleteAccount())} className="btn min-h-12 bg-personal text-personal-tint hover:opacity-90">
              {busy ? "Deleting…" : "Delete everything"}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
