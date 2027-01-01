import { cookies } from "next/headers";
import { signOut } from "@/auth";
import { PageTransition } from "@/components/PageTransition";
import { ThemeChoice } from "@/components/ThemeChoice";
import { toScheme } from "@/lib/scheme";
import { authConfigured, getUserEmail, requireUserId } from "@/lib/user";

export default async function ProfilePage() {
  await requireUserId();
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
      </div>
    </PageTransition>
  );
}
