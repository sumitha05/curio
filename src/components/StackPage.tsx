import type { ReactNode } from "react";
import { BackButton } from "@/components/BackButton";
import { PageTransition } from "@/components/PageTransition";

/** A page that is opened from another one, with its name and a way back. `back` is where that goes when this page was opened by itself. */
export function StackPage({ title, back, action, children }: { title: string; back: string; action?: ReactNode; children: ReactNode }) {
  return (
    <PageTransition>
      <div className="mx-auto flex max-w-2xl flex-col gap-7 p-5 md:px-8 md:py-10">
        <header className="flex min-h-11 items-center gap-1">
          <BackButton href={back} className="-ml-3" />
          <h1 className="display flex-1 text-[30px] leading-[38px]">{title}</h1>
          {action}
        </header>
        {children}
      </div>
    </PageTransition>
  );
}
