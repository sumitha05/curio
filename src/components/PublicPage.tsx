import Link from "next/link";
import { Logo } from "@/components/Logo";

/** What visitors who aren't signed in see above a shared page. `app` is the same place in the phone app. */
export function PublicBar({ app }: { app: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 px-5 py-3 md:px-8">
      <Link href="/" className="mr-auto flex items-center gap-2 text-accent">
        <Logo className="size-7" />
        <span className="display text-2xl text-ink">Curio</span>
      </Link>
      <a href={`curio://${app}`} className="btn btn-outline md:hidden">
        Open in the app
      </a>
      <Link href="/signin" className="btn btn-primary">
        Sign in
      </Link>
    </div>
  );
}
