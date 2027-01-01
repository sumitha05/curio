import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";

/** The frame around what anyone with a link can see. `app` is the same place in the phone app. */
export function PublicPage({ app, children }: { app: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-8 p-6 md:py-10">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-accent">
          <Logo className="size-7" />
          <span className="display text-2xl text-ink">Curio</span>
        </span>
        <a href={`curio://${app}`} className="btn btn-primary">
          Open in the app
        </a>
      </div>
      {children}
    </main>
  );
}
