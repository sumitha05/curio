import * as Crypto from "expo-crypto";
import { Image } from "expo-image";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import { createContext, type PropsWithChildren, use, useCallback, useEffect, useState } from "react";
import { api, setApiSession, SITE } from "@/lib/api";

const KEY = "curio-session";
const REDIRECT = "curio://signed-in";

export type Session = { email: string; token: string };
export type Method = "google" | "github";

const base64url = (value: string) => value.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/**
 * Signs in with the phone's browser, since Google does not allow it inside an app.
 * The browser returns a short-lived code, which only works together with `verifier`.
 */
async function signInWithBrowser(method: Method): Promise<Session | null> {
  const verifier = Array.from(Crypto.getRandomBytes(32), (b) => b.toString(16).padStart(2, "0")).join("");
  const challenge = base64url(
    await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 }),
  );
  const result = await WebBrowser.openAuthSessionAsync(`${SITE}/app-signin?method=${method}&challenge=${challenge}`, REDIRECT);
  if (result.type !== "success") return null; // closed without finishing
  const code = new URL(result.url).searchParams.get("code");
  if (!code) return null;
  return api<Session>("/token", "POST", { code, verifier });
}

type Value = { session: Session | null; loading: boolean; signIn: (method: Method) => Promise<void>; signOut: () => void };
const SessionContext = createContext<Value | null>(null);

export function useSession() {
  const value = use(SessionContext);
  if (!value) throw new Error("useSession needs a SessionProvider");
  return value;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const signOut = useCallback(() => {
    setApiSession(null, () => {});
    setSession(null);
    SecureStore.deleteItemAsync(KEY).catch(() => {});
    // Saved pictures shouldn't stay on the phone for the next person.
    Image.clearDiskCache().catch(() => {});
    Image.clearMemoryCache().catch(() => {});
  }, []);

  const start = useCallback(
    (next: Session) => {
      setApiSession(next.token, signOut);
      setSession(next);
    },
    [signOut],
  );

  useEffect(() => {
    SecureStore.getItemAsync(KEY)
      .then((saved) => {
        if (saved) start(JSON.parse(saved) as Session);
      })
      .catch(() => {}) // unreadable: ask to sign in again
      .finally(() => setLoading(false));
  }, [start]);

  const signIn = useCallback(
    async (method: Method) => {
      const next = await signInWithBrowser(method);
      if (!next) return;
      await SecureStore.setItemAsync(KEY, JSON.stringify(next));
      start(next);
    },
    [start],
  );

  return <SessionContext value={{ session, loading, signIn, signOut }}>{children}</SessionContext>;
}
