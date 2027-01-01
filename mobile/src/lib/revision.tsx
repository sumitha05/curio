import * as Notifications from "expo-notifications";
import { usePathname, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { createContext, type PropsWithChildren, use, useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { api, type ConceptStatus, type CoverChoice } from "@/lib/api";
import { planReminders, type RevisionTopic } from "@/lib/revision-plan";
import { useSession } from "@/lib/session";

// Reminders to go back over a Master topic. The phone itself keeps the coming month's reminders, so they arrive
// while Curio is closed or offline. They are planned again whenever Curio opens or something changes.

export type Revision = { masters: number; needed: number; topics: (RevisionTopic & CoverChoice & { status: ConceptStatus; isMaster: boolean })[]; due: number };
type Settings = { on: boolean; hour: number };

const KEY = "curio-revision";
const CHANNEL = "revision";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

function savedSettings(): Settings {
  try {
    return { on: true, hour: 19, ...JSON.parse(SecureStore.getItem(KEY) ?? "{}") };
  } catch {
    return { on: true, hour: 19 };
  }
}

/** Replaces every planned reminder. Returns whether the phone lets Curio show them. */
async function remind(revision: Revision | null, { on, hour }: Settings) {
  const plan = on && revision ? planReminders(revision.topics, hour) : [];
  let allowed = true;
  if (plan.length > 0) {
    // Android only asks for permission once there is a channel.
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: "Revision reminders", importance: Notifications.AndroidImportance.HIGH });
    const permission = await Notifications.getPermissionsAsync();
    allowed = permission.granted || (permission.canAskAgain && (await Notifications.requestPermissionsAsync()).granted);
  }
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!allowed) return false;
  for (const { topic, at } of plan) {
    await Notifications.scheduleNotificationAsync({
      content: { title: `Time to revise: ${topic.title}`, body: "What do you remember about it?", data: { revise: topic.id } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    });
  }
  return true;
}

type Value = Settings & { revision: Revision | null; blocked: boolean; change: (settings: Partial<Settings>) => void; refresh: () => Promise<void> };
const RevisionContext = createContext<Value | null>(null);

export function useRevision() {
  const value = use(RevisionContext);
  if (!value) throw new Error("useRevision needs a RevisionProvider");
  return { ...value, waiting: value.revision?.topics.slice(0, value.revision.due) ?? [] }; // the ones to go back over now
}

export function RevisionProvider({ children }: PropsWithChildren) {
  const { session, loading } = useSession();
  const [settings, setSettings] = useState(savedSettings);
  const [loaded, setLoaded] = useState<{ token: string; revision: Revision } | null>(null);
  const [blocked, setBlocked] = useState(false);
  const token = session?.token ?? null;
  const revision = loaded && loaded.token === token ? loaded.revision : null;

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      const next = await api<Revision>("/revision");
      setLoaded({ token, revision: next });
    } catch {
      // Offline: the reminders planned before still stand.
    }
  }, [token]);

  // When Curio opens, and each time it comes back.
  useEffect(() => {
    refresh();
    const listener = AppState.addEventListener("change", (state) => state === "active" && refresh());
    return () => listener.remove();
  }, [refresh]);

  // One plan at a time, so two never mix.
  const queue = useRef(Promise.resolve());
  useEffect(() => {
    if (loading || (token && !revision)) return;
    queue.current = queue.current.then(async () => setBlocked(!(await remind(revision, settings)))).catch(() => {});
  }, [loading, token, revision, settings]);

  const change = useCallback(
    (next: Partial<Settings>) => {
      const all = { ...settings, ...next };
      setSettings(all);
      SecureStore.setItemAsync(KEY, JSON.stringify(all)).catch(() => {});
    },
    [settings],
  );

  return <RevisionContext value={{ ...settings, revision, blocked, change, refresh }}>{children}</RevisionContext>;
}

/**
 * Opens the topic when its reminder is tapped, also when that starts Curio.
 * Used by the tabs, because the signed-in screens don’t exist any earlier. The start page (“/”) moves on to
 * another page by itself, which would replace the topic, so this waits for that.
 */
export function useReminderTaps() {
  const router = useRouter();
  const starting = usePathname() === "/";
  const response = Notifications.useLastNotificationResponse();
  const id = response?.notification.request.content.data?.revise;
  useEffect(() => {
    if (starting || typeof id !== "string") return;
    Notifications.clearLastNotificationResponse();
    router.push(`/revise/${id}`);
  }, [starting, id, router]);
}
