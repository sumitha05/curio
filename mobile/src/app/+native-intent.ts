/** Decides where links into the app go. */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string | null {
  try {
    const { hostname, pathname } = new URL(path, "curio://app");
    if (hostname === "expo-sharing") return `/capture?shared=${Date.now()}`; // shared from another app; the number makes each share new
    if (hostname === "signed-in") return initial ? "/" : null; // the sign-in screen is waiting for this itself
    const shared = /^\/?([a-z0-9_]{3,20})(?:\/([0-9a-f-]{36}))?\/?$/.exec(hostname === "u" ? pathname : "");
    if (shared) return shared[2] ? `/shared/${shared[2]}` : `/person/${shared[1]}`; // from a shared link's page
    return path;
  } catch {
    return "/";
  }
}
