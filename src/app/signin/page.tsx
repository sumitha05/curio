import { redirect } from "next/navigation";
import { signIn, signInMethods } from "@/auth";
import { Logo } from "@/components/Logo";
import { authConfigured, getUserId } from "@/lib/user";

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  if (await getUserId()) redirect("/concepts");
  const { error } = await searchParams;
  return (
    <div className="flex min-h-dvh items-center justify-center bg-fill p-7 text-on-fill">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Logo className="h-44 self-start" />
        <h1 className="display text-[76px] leading-[80px] text-on-fill">Curio</h1>
        <p className="text-lg leading-6 text-on-fill-soft">Make curiosity visible, interconnected and reusable.</p>
        {error && (
          <p role="alert" className="notice">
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
                <button type="submit" className={`btn w-full ${index === 0 ? "bg-on-fill text-[#2a42aa]" : "border border-on-fill text-on-fill"}`}>
                  {method.label}
                </button>
              </form>
            ))}
          </div>
        ) : (
          <p className="notice">Sign-in is not set up yet. Add the AUTH_ variables from .env.example.</p>
        )}
      </div>
    </div>
  );
}
