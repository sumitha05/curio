import * as Application from "expo-application";
import { File, Paths } from "expo-file-system";
import { startActivityAsync } from "expo-intent-launcher";
import { createContext, type PropsWithChildren, use, useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import { getAppInfo, messageFor, type Release } from "./api";

// Curio is installed from a file, so it looks for new versions itself.
// An app from Google Play is updated by Play, which doesn't allow this: remove it (and its permission) before publishing there.
export const canUpdate = Platform.OS === "android";

const HOUR = 60 * 60 * 1000;
const FLAG_GRANT_READ_URI_PERMISSION = 1;

type Value = {
  release: Release | null;
  checking: boolean;
  message: string | null;
  check: (asked?: boolean) => Promise<void>;
  dismiss: () => void;
};
const UpdateContext = createContext<Value | null>(null);

export function useUpdate() {
  const value = use(UpdateContext);
  if (!value) throw new Error("useUpdate needs an UpdateProvider");
  return value;
}

export function UpdateProvider({ children }: PropsWithChildren) {
  const [release, setRelease] = useState<Release | null>(null);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const lastCheck = useRef(0);
  const later = useRef(0); // the version "Later" was chosen for, until the app is next started

  /** `asked` is true when someone pressed the button, so they get an answer either way. */
  const check = useCallback(async (asked = false) => {
    if (!canUpdate) return;
    lastCheck.current = Date.now();
    if (asked) {
      setChecking(true);
      setMessage(null);
    }
    try {
      const { android } = await getAppInfo();
      const newer = android && android.versionCode > Number(Application.nativeBuildVersion) ? android : null;
      if (newer && (asked || newer.versionCode !== later.current)) setRelease(newer);
      else if (asked) setMessage("You have the newest version.");
    } catch (error) {
      if (asked) setMessage(messageFor(error));
    } finally {
      if (asked) setChecking(false);
    }
  }, []);

  const dismiss = useCallback(() => {
    later.current = release?.versionCode ?? 0;
    setRelease(null);
  }, [release]);

  // When the app opens, and when it is opened again after a while.
  useEffect(() => {
    check();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active" && Date.now() - lastCheck.current > HOUR) check();
    });
    return () => listener.remove();
  }, [check]);

  return <UpdateContext value={{ release, checking, message, check, dismiss }}>{children}</UpdateContext>;
}

/** Downloads the new version and hands it to Android, which asks before installing. Android only accepts it if it has Curio's own signature. */
export async function installUpdate(release: Release, onProgress: (part: number) => void, signal: AbortSignal) {
  const file = new File(Paths.cache, "curio-update.apk");
  if (!(file.exists && file.size === release.size)) {
    if (file.exists) file.delete();
    await File.createDownloadTask(release.url, file, {
      signal,
      onProgress: ({ bytesWritten }) => onProgress(Math.min(1, bytesWritten / release.size)),
    }).downloadAsync();
    if (signal.aborted) return;
    if (file.size !== release.size) {
      file.delete();
      throw new Error("The download is incomplete");
    }
  }
  onProgress(1);
  await startActivityAsync("android.intent.action.VIEW", {
    data: file.contentUri,
    type: "application/vnd.android.package-archive",
    flags: FLAG_GRANT_READ_URI_PERMISSION,
  });
}
