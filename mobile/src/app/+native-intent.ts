/** Decides where links into the app go. */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string | null {
  try {
    const { hostname } = new URL(path, "curio://app");
    if (hostname === "expo-sharing") return `/capture?shared=${Date.now()}`; // shared from another app; the number makes each share new
    if (hostname === "signed-in") return initial ? "/" : null; // the sign-in screen is waiting for this itself
    return path;
  } catch {
    return "/";
  }
}
