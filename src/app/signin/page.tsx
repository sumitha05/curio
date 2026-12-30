import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { authConfigured, getUserId } from "@/lib/user";

export default async function SignInPage() {
  if (await getUserId()) redirect("/concepts");
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <div className="flex w-full max-w-sm flex-col gap-5 rounded-[20px] bg-panel p-8">
        <h1 className="display text-[44px] leading-[48px]">Curio</h1>
        <p className="text-muted">Make curiosity visible, interconnected and reusable.</p>
        {authConfigured ? (
          <form
            action={async () => {
              "use server";
              await signIn("github", { redirectTo: "/concepts" });
            }}
          >
            <button type="submit" className="btn btn-primary w-full">
              Sign in with GitHub
            </button>
          </form>
        ) : (
          <p className="text-soft">Sign-in is not set up yet. Add the AUTH_ variables from .env.example.</p>
        )}
      </div>
    </div>
  );
}
