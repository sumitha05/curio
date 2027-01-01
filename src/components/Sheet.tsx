"use client";

import { X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, ViewTransition } from "react";

type Props = { label: string; children: React.ReactNode };

/** A bottom sheet on phones and a centred window on larger screens. Closing it goes back to the page underneath. */
export function Sheet({ path, ...props }: Props & { path: string }) {
  // Next.js keeps the sheet's slot as it was when another page opens, so it hides itself.
  const router = useRouter();
  return usePathname() === path ? <Dialog {...props} onClose={() => router.back()} /> : null;
}

/** The sheet itself. It slides away before `onClose` is called, which has to take it off the page. */
export function Dialog({ label, onClose, children }: Props & { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useRef<number | null>(null);
  const closing = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    // Start in the first field, not on the close button.
    dialog.querySelector<HTMLElement>("form input:not([type=hidden])")?.focus();
  }, []);

  function close() {
    const typed = ref.current?.querySelector("[data-unsaved]") || [...(ref.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input:not([type=radio], [type=hidden]), input[name=sourceUrl], textarea") ?? [])].some((field) => field.value.trim());
    if (typed && !confirm("Close without saving?")) return moveTo(0);
    // Slide away first, then go back.
    const dialog = ref.current;
    if (!dialog || closing.current) return;
    closing.current = true;
    dialog.dataset.closing = "";
    dialog.style.translate = "";
    Promise.allSettled(dialog.getAnimations().map((animation) => animation.finished)).then(onClose);
  }

  function moveTo(y: number) {
    if (!ref.current) return;
    ref.current.style.translate = y > 0 ? `0 ${y}px` : "";
    ref.current.toggleAttribute("data-dragging", y > 0); // follow the finger exactly
  }

  return (
    // Saving opens another page: the sheet slides away as that page appears.
    <ViewTransition exit="sheet-out" default="none">
      <dialog
        ref={ref}
        aria-label={label}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onPointerDown={(event) => event.target === event.currentTarget && close()}
        className="sheet mx-0 mt-auto mb-0 max-h-[92dvh] w-full max-w-none flex-col overflow-hidden rounded-t-[28px] bg-panel text-ink open:flex md:m-auto md:max-w-xl md:rounded-[28px]"
      >
        <div
          className="flex h-9 flex-none touch-none items-center justify-center md:hidden"
          onPointerDown={(event) => {
            drag.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => drag.current !== null && moveTo(event.clientY - drag.current)}
          onPointerUp={(event) => {
            const far = drag.current !== null && event.clientY - drag.current > 90;
            drag.current = null;
            ref.current?.removeAttribute("data-dragging");
            if (far) close();
            else moveTo(0);
          }}
          onPointerCancel={() => {
            drag.current = null;
            moveTo(0);
          }}
        >
          <span className="h-1.5 w-11 rounded-full bg-line" />
        </div>
        <button type="button" aria-label="Close" onClick={close} className="absolute top-7 right-4 flex size-11 cursor-pointer items-center justify-center rounded-full text-accent hover:bg-raised md:top-6 md:right-6">
          <X aria-hidden="true" size={22} />
        </button>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] md:p-8">{children}</div>
      </dialog>
    </ViewTransition>
  );
}
