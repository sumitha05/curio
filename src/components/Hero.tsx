import type { ReactNode } from "react";
import { BackButton } from "@/components/BackButton";
import { Cover, type Covered } from "@/components/Cover";

/** A topic's page: its picture over the whole width, its name where the picture fades into the page, and the rest below. */
export function Hero({ topic, back, actions, heading, children }: { topic: Covered; back?: string; actions?: ReactNode; heading: ReactNode; children: ReactNode }) {
  return (
    <article>
      <div className="relative h-80">
        {/* On a computer it goes on under the sidebar, up to its curve, and starts softly at the top like the sidebar does. */}
        <div className="absolute inset-0 md:left-[calc(-1*var(--sidebar,0px))]">
          <Cover topic={topic} gap={12} className="h-full" />
          <div aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-transparent from-30% via-bg/70 via-70% to-bg" />
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-28 bg-linear-to-b from-bg to-transparent max-md:hidden" />
        </div>
        <div className="absolute inset-x-3 top-3 flex items-center justify-between md:inset-x-6 md:top-5">
          {back ? <BackButton href={back} className="bg-bg/65 backdrop-blur-sm" /> : <span />}
          <div className="flex items-center rounded-full bg-bg/65 backdrop-blur-sm">{actions}</div>
        </div>
      </div>
      <div className="relative mx-auto -mt-24 flex max-w-2xl flex-col gap-8 px-5 pb-10 md:px-8">
        <div className="flex flex-col items-start gap-3">{heading}</div>
        {children}
      </div>
    </article>
  );
}
