import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";

// Curio is a personal app: ALLOWED_EMAILS (comma separated) limits who can sign in.
// Online, an empty list lets nobody in, so a missing setting never opens the app to everyone.
const allowed = (process.env.ALLOWED_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub],
  pages: { signIn: "/signin" },
  callbacks: {
    signIn({ user }) {
      if (!user.email) return false;
      if (allowed.length === 0) return process.env.NODE_ENV !== "production";
      return allowed.includes(user.email.toLowerCase());
    },
  },
});
