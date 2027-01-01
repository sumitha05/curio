"use client";

import { block } from "@/app/people-actions";
import { useAct } from "@/lib/use-act";

export function Unblock({ handle, name }: { handle: string; name: string }) {
  const { busy, error, run } = useAct();
  return (
    <>
      {error && <span role="alert" className="text-[13px] text-muted">{error}</span>}
      <button type="button" aria-label={`Unblock ${name}`} disabled={busy} onClick={() => run(() => block(handle, false))} className="btn btn-secondary">
        Unblock
      </button>
    </>
  );
}
