"use client";

import { Flag } from "lucide-react";
import { useState } from "react";
import { type Reported, ReportSheet } from "@/components/ReportSheet";

export function ReportButton({ label, about, small }: { label: string; about: Reported; small?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-label={label} title={label} onClick={() => setOpen(true)} className={`icon-button ${small ? "!text-muted" : ""}`}>
        <Flag aria-hidden="true" size={small ? 15 : 20} />
      </button>
      <ReportSheet about={open ? about : null} onClose={() => setOpen(false)} />
    </>
  );
}
