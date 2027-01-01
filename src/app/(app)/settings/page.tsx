import { Ban, ChevronRight, MessageCircle, ShieldCheck } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import release from "@/app-release.json";
import { signOut } from "@/auth";
import { DeleteAccount } from "@/components/DeleteAccount";
import { StackPage } from "@/components/StackPage";
import { ThemeChoice } from "@/components/ThemeChoice";
import { toScheme } from "@/lib/scheme";
import { authConfigured, getUserEmail, requireUserId } from "@/lib/user";

/** How Curio looks, the phone app, and the account. */
export default async function SettingsPage() {
  await requireUserId();
  const email = process.env.CONTACT_EMAIL;
  const end = <ChevronRight aria-hidden="true" size={20} className="text-muted" />;
  return (
    <StackPage title="Settings" back="/profile">
      <section className="flex flex-col gap-2.5">
        <h2 className="heading">Appearance</h2>
        <ThemeChoice saved={toScheme((await cookies()).get("scheme")?.value)} />
      </section>
      <section className="flex flex-col gap-1">
        <h2 className="heading">Reminders</h2>
        <p className="text-[15px] leading-[22px] text-soft">Revision reminders come from the phone app. Here, what is ready to revise waits on Curios.</p>
      </section>
      <section className="flex flex-col gap-2.5">
        <h2 className="heading">App</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[15px]">Curio for Android, version {release.version}</p>
          <a href={release.url} className="btn btn-outline">
            Download
          </a>
        </div>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="heading">Account</h2>
        <p className="text-[15px] break-words text-muted">Signed in as {await getUserEmail()}</p>
        <Link href="/settings/blocked" transitionTypes={["nav-forward"]} className="row">
          <Ban aria-hidden="true" size={22} className="text-accent" />
          <span className="flex-1 text-base font-semibold">Blocked people</span>
          {end}
        </Link>
        <Link href="/privacy" className="row">
          <ShieldCheck aria-hidden="true" size={22} className="text-accent" />
          <span className="flex-1 text-base font-semibold">Privacy policy</span>
          {end}
        </Link>
        {email && (
          <a href={`mailto:${email}?subject=${encodeURIComponent("About Curio")}`} className="row">
            <MessageCircle aria-hidden="true" size={22} className="text-accent" />
            <span className="flex-1 text-base font-semibold">Say hi to the mind behind Curio</span>
            {end}
          </a>
        )}
        {authConfigured && (
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/signin" });
            }}
            className="pt-2"
          >
            <button type="submit" className="btn btn-secondary min-h-12 w-full">
              Sign out
            </button>
          </form>
        )}
        <DeleteAccount />
      </section>
    </StackPage>
  );
}
