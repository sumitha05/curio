import { GoogleSignin } from "@react-native-google-signin/google-signin";
import * as Crypto from "expo-crypto";
import { Image } from "expo-image";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import { createContext, type PropsWithChildren, use, useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";
import { api, getAppInfo, SITE } from "@/lib/api";
import { closeOffline, forgetOffline, openOffline } from "@/lib/offline";
import { setApiSession } from "@/lib/request";

const KEY = "curio-session";
const REDIRECT = "curio://signed-in";

/** `welcome` is set for someone new, until what they entered in the welcome is kept. */
export type Session = { email: string; token: string; welcome?: boolean };
export type Method = "google" | "github";

const base64url = (value: string) => value.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/**
 * Signs in with the phone's browser.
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

/** Google's own account picker, or "unavailable" when the browser has to be used instead. */
async function signInWithGoogle(): Promise<Session | null | "unavailable"> {
  const { googleClientId } = await getAppInfo();
  if (!googleClientId || Platform.OS !== "android") return "unavailable";
  let idToken: string | null;
  try {
    GoogleSignin.configure({ webClientId: googleClientId });
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: false });
    await GoogleSignin.signOut(); // always ask which account to use
    const result = await GoogleSignin.signIn();
    if (result.type === "cancelled") return null;
    idToken = result.data.idToken;
  } catch {
    return "unavailable"; // no Play services, or this build isn't registered with Google
  }
  return idToken ? api<Session>("/token/google", "POST", { idToken }) : "unavailable";
}

type Value = { session: Session | null; loading: boolean; /** `first` is done before the signed-in screens open. */ signIn: (method: Method, first?: (session: Session) => Promise<unknown>) => Promise<Session | null>; signOut: () => void; endWelcome: () => void };
const SessionContext = createContext<Value | null>(null);

export function useSession() {
  const value = use(SessionContext);
  if (!value) throw new Error("useSession needs a SessionProvider");
  return value;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const end = useCallback(() => {
    setApiSession(null, () => {});
    setSession(null);
    GoogleSignin.signOut().catch(() => {});
    SecureStore.deleteItemAsync(KEY).catch(() => {});
    // Saved pictures shouldn't stay on the phone for the next person.
    Image.clearDiskCache().catch(() => {});
    Image.clearMemoryCache().catch(() => {});
  }, []);
  const signOut = useCallback(() => {
    forgetOffline();
    end();
  }, [end]);
  // Curio ended it, for example after half a year. What wasn’t sent yet waits for the same person to sign in again.
  const expired = useCallback(() => {
    closeOffline();
    end();
  }, [end]);

  const start = useCallback(
    async (next: Session, first?: (session: Session) => Promise<unknown>) => {
      setApiSession(next.token, expired);
      openOffline(next.email);
      await first?.(next);
      setSession(next);
    },
    [expired],
  );

  useEffect(() => {
    SecureStore.getItemAsync(KEY)
      .then((saved) => {
        if (saved) return start(JSON.parse(saved) as Session);
      })
      .catch(() => {}) // unreadable: ask to sign in again
      .finally(() => setLoading(false));
  }, [start]);

  const signIn = useCallback(
    async (method: Method, first?: (session: Session) => Promise<unknown>) => {
      let next = method === "google" ? await signInWithGoogle() : "unavailable";
      if (next === "unavailable") next = await signInWithBrowser(method);
      if (!next) return null;
      await SecureStore.setItemAsync(KEY, JSON.stringify(next));
      await start(next, first);
      return next;
    },
    [start],
  );

  const endWelcome = useCallback(() => {
    setSession((now) => now && { ...now, welcome: false });
    SecureStore.getItemAsync(KEY)
      .then(async (saved) => {
        if (saved) await SecureStore.setItemAsync(KEY, JSON.stringify({ ...JSON.parse(saved), welcome: false }));
      })
      .catch(() => {});
  }, []);

  return <SessionContext value={{ session, loading, signIn, signOut, endWelcome }}>{children}</SessionContext>;
}
