import * as Notifications from "expo-notifications";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { StackScreen } from "@/components/Screen";
import { Timeline } from "@/components/Timeline";
import { Button, Empty, Loading, Notice, Title, Txt } from "@/components/ui";
import { api, type ConceptDetail, messageFor, useApi } from "@/lib/api";
import { useRevision } from "@/lib/revision";
import { useCard } from "@/lib/theme";

/** Going back over a topic: first try to remember it, then check the notes. */
export default function Revise() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Topic key={id} id={id} />;
}

function Topic({ id }: { id: string }) {
  const card = useCard();
  const router = useRouter();
  const { revision, refresh } = useRevision();
  const { data, error, reload } = useApi<ConceptDetail>(`/concepts/${id}`);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [days, setDays] = useState<number | null>(null); // until it comes back, once it is revised

  const leave = () => (router.canGoBack() ? router.back() : router.replace("/discoveries"));

  async function answer(remembered: boolean) {
    setBusy(remembered ? "yes" : "no");
    setProblem(null);
    try {
      const done = await api<{ days: number }>(`/concepts/${id}/revision`, "POST", { remembered });
      Notifications.dismissAllNotificationsAsync().catch(() => {});
      await refresh();
      setDays(done.days);
    } catch (e) {
      setProblem(messageFor(e));
    } finally {
      setBusy(null);
    }
  }

  if (!data) {
    return (
      <StackScreen title="Revise">
        <Loading error={error} retry={reload} />
      </StackScreen>
    );
  }
  const { concept, connections, timeline } = data;

  if (days !== null) {
    const next = revision && revision.due > 0 ? revision.topics.find((topic) => topic.id !== id) : null;
    return (
      <StackScreen title="Revise">
        <View style={{ gap: 6 }}>
          <Title size={40}>{concept.title}</Title>
          <Txt tone="soft">{`Done. It comes back ${days === 1 ? "tomorrow" : `in ${days} days`}.`}</Txt>
        </View>
        <Button look="primary" title="Done" onPress={leave} />
        {next && <Button title={`Revise ${next.title} too`} onPress={() => router.replace(`/revise/${next.id}`)} />}
      </StackScreen>
    );
  }

  return (
    <StackScreen title="Revise">
      <View style={{ gap: 6 }}>
        <Title size={40}>{concept.title}</Title>
        <Txt tone="soft">What do you remember about it? Say it in your own words first.</Txt>
      </View>
      {!open ? (
        <Button look="primary" title="Show my notes" onPress={() => setOpen(true)} />
      ) : (
        <>
          {concept.shortDescription === "" && timeline.length === 0 && connections.length === 0 && <Empty>You haven’t written anything about this topic yet.</Empty>}
          {concept.shortDescription !== "" && (
            <View style={[card, { padding: 18 }]}>
              <Txt>{concept.shortDescription}</Txt>
            </View>
          )}
          <Timeline entries={timeline} />
          {connections.length > 0 && (
            <View style={[card, { gap: 12, padding: 18 }]}>
              {connections.map((c) => (
                <View key={c.id}>
                  <Txt size={12} tone="muted">{c.outgoing ? `${c.type} →` : `← ${c.type}`}</Txt>
                  <Txt>{c.otherTitle}</Txt>
                </View>
              ))}
            </View>
          )}
          {problem && <Notice alert>{problem}</Notice>}
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Button look="primary" style={{ flex: 1 }} title="I remembered it" busy={busy === "yes"} disabled={busy !== null} onPress={() => answer(true)} />
            <Button style={{ flex: 1 }} title="Not quite" busy={busy === "no"} disabled={busy !== null} onPress={() => answer(false)} />
          </View>
          <Button look="quiet" title="Open full note" onPress={() => router.push(`/concept/${id}`)} />
        </>
      )}
    </StackScreen>
  );
}
