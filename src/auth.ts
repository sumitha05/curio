import NextAuth, { type Account, type Profile } from "next-auth";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";

const env = process.env;

/** The sign-in methods whose keys are set. */
export const signInMethods = [
  { id: "google", label: "Continue with Google", ready: Boolean(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET) },
  { id: "github", label: "Continue with GitHub", ready: Boolean(env.AUTH_GITHUB_ID && env.AUTH_GITHUB_SECRET) },
].filter((method) => method.ready);

const ready = (id: string) => signInMethods.some((method) => method.id === id);

// ALLOWED_EMAILS (comma separated) limits who can sign in.
// "*" opens Curio to everyone. Online, an empty list lets nobody in, so a missing setting never opens the app to everyone.
const allowed = (env.ALLOWED_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export function isAllowed(email: string) {
  if (allowed.length === 0) return env.NODE_ENV !== "production";
  return allowed.includes("*") || allowed.includes(email);
}

/** Whether someone is on the list by name, and not only because it is open to everyone. They may try Pro before it can be bought. */
export const isTester = (email: string) => allowed.includes(email) || env.NODE_ENV !== "production";

/**
 * An account is found by its email, whichever way someone signs in, so the provider
 * must confirm that the email really belongs to them.
 */
async function isVerified(email: string, account?: Account | null, profile?: Profile) {
  if (account?.provider === "google") return profile?.email_verified === true;
  if (account?.provider !== "github") return false;
  const response = await fetch("https://api.github.com/user/emails", {
    headers: { Authorization: `Bearer ${account.access_token}`, "User-Agent": "curio" },
    cache: "no-store",
  });
  if (!response.ok) return false;
  const emails: { email: string; verified: boolean }[] = await response.json();
  return emails.some((entry) => entry.verified && entry.email.toLowerCase() === email);
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    // Always ask which Google account to use, so a wrong pick can be corrected.
    ...(ready("google") ? [Google({ authorization: { params: { prompt: "select_account" } } })] : []),
    ...(ready("github") ? [GitHub] : []),
  ],
  pages: { signIn: "/signin", error: "/signin" },
  callbacks: {
    async signIn({ user, account, profile }) {
      const email = user.email?.toLowerCase();
      return Boolean(email && isAllowed(email) && (await isVerified(email, account, profile)));
    },
  },
});
