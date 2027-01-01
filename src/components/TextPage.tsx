import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";

/** How to reach whoever runs this Curio, from the settings. */
export function Contact() {
  const email = process.env.CONTACT_EMAIL;
  const code = process.env.SOURCE_URL;
  if (email) return <a href={`mailto:${email}`} className="text-accent underline">{email}</a>;
  if (code) return <a href={`${code}/issues`} className="text-accent underline">Curio’s page on GitHub</a>;
  return <>the person who runs Curio</>;
}

/** A page of plain text that anyone can read, such as the privacy policy. */
export function TextPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-8 p-6 md:py-10">
      <Link href="/signin" className="flex items-center gap-2 self-start text-accent">
        <Logo className="size-7" />
        <span className="display text-2xl text-ink">Curio</span>
      </Link>
      <header>
        <h1 className="display text-[44px] leading-[50px]">{title}</h1>
        <p className="text-muted">Last changed {updated}</p>
      </header>
      <div className="flex flex-col gap-6 text-soft [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_section]:flex [&_section]:flex-col [&_section]:gap-2">{children}</div>
    </main>
  );
}
