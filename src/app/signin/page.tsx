import Link from "next/link";
import { redirect } from "next/navigation";
import { signIn, signInMethods } from "@/auth";
import { Logo } from "@/components/Logo";
import { authConfigured, getUserId } from "@/lib/user";

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  if (await getUserId()) redirect("/concepts");
  const { error } = await searchParams;
  return (
    <div className="flex min-h-dvh items-center justify-center p-7">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Logo className="h-44 self-start text-accent" />
        <h1 className="display text-[76px] leading-[80px]">Curio</h1>
        <p className="text-lg leading-6 text-soft">Keep what you find, connect it to what you know, and see it grow into a brain of your own.</p>
        {error && (
          <p role="alert" className="notice">
            {error === "AccessDenied"
              ? "That account can’t be used here. Try another one, and make sure its email address is confirmed."
              : "Sign-in didn’t work. Please try again."}
          </p>
        )}
        {authConfigured ? (
          <div className="flex flex-col gap-3">
            {signInMethods.map((method, index) => (
              <form
                key={method.id}
                action={async () => {
                  "use server";
                  await signIn(method.id, { redirectTo: "/concepts" });
                }}
              >
                <button type="submit" className={`btn w-full ${index === 0 ? "btn-primary" : "btn-outline"}`}>
                  {method.label}
                </button>
              </form>
            ))}
          </div>
        ) : (
          <p className="notice">Sign-in is not set up yet. Add the AUTH_ variables from .env.example.</p>
        )}
        <p className="text-sm text-muted">
          By continuing, you agree to the <Link href="/terms" className="text-accent underline">terms</Link> and the <Link href="/privacy" className="text-accent underline">privacy policy</Link>.
        </p>
      </div>
    </div>
  );
}
