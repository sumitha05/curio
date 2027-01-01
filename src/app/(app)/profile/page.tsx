import { cookies } from "next/headers";
import { MessageCircle } from "lucide-react";
import { signOut } from "@/auth";
import { PageTransition } from "@/components/PageTransition";
import { ThemeChoice } from "@/components/ThemeChoice";
import { toScheme } from "@/lib/scheme";
import { authConfigured, getUserEmail, requireUserId } from "@/lib/user";

export default async function ProfilePage() {
  await requireUserId();
  const email = process.env.CONTACT_EMAIL;
  return (
    <PageTransition>
      <div className="flex max-w-xl flex-col gap-6 p-6 md:p-8">
        <h1 className="display text-[35px] leading-[43px]">Profile</h1>
        <section className="card flex flex-col gap-1 p-5">
          <h2 className="label">Signed in as</h2>
          <p className="font-semibold break-words">{await getUserEmail()}</p>
        </section>
        <section className="card p-5">
          <ThemeChoice saved={toScheme((await cookies()).get("scheme")?.value)} />
        </section>
        {authConfigured && (
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/signin" });
            }}
          >
            <button type="submit" className="btn btn-secondary w-full">
              Sign out
            </button>
          </form>
        )}
        {email && (
          <a href={`mailto:${email}?subject=${encodeURIComponent("About Curio")}`} className="card flex items-center gap-4 p-5 hover:opacity-80">
            <MessageCircle aria-hidden="true" size={23} className="flex-none text-accent" />
            <span className="flex flex-col">
              <span className="font-semibold">Say hi to the mind behind Curio</span>
              <span className="text-sm text-muted">An idea, a question or something broken? Write to me.</span>
            </span>
          </a>
        )}
      </div>
    </PageTransition>
  );
}
