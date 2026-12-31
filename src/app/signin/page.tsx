import { redirect } from "next/navigation";
import { signIn, signInMethods } from "@/auth";
import { authConfigured, getUserId } from "@/lib/user";

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  if (await getUserId()) redirect("/concepts");
  const { error } = await searchParams;
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <div className="flex w-full max-w-sm flex-col gap-5 rounded-[20px] bg-panel p-8">
        <h1 className="display text-[44px] leading-[48px]">Curio</h1>
        <p className="text-muted">Make curiosity visible, interconnected and reusable.</p>
        {error && (
          <p role="alert" className="rounded-[4px] bg-raised px-4 py-3 text-soft">
            {error === "AccessDenied"
              ? "Curio is invite-only for now, and that email isn’t on the list. Try another account, or ask for an invite."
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
                <button type="submit" className={`btn w-full ${index === 0 ? "btn-primary" : "btn-secondary"}`}>
                  {method.label}
                </button>
              </form>
            ))}
          </div>
        ) : (
          <p className="text-soft">Sign-in is not set up yet. Add the AUTH_ variables from .env.example.</p>
        )}
      </div>
    </div>
  );
}
