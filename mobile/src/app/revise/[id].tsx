import * as Notifications from "expo-notifications";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { BottomSheet } from "@/components/BottomSheet";
import { StackScreen } from "@/components/Screen";
import { Timeline } from "@/components/Timeline";
import { Button, Loading, Notice, Title, Txt } from "@/components/ui";
import { api, type ConceptDetail, messageFor, useApi } from "@/lib/api";
import { useRevision } from "@/lib/revision";
import { useCard } from "@/lib/theme";
import { done as finished } from "@/lib/touch";

/** Going back over a topic: first try to remember it, then check the notes. */
export default function Revise() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Topic key={id} id={id} />;
}

function Topic({ id }: { id: string }) {
  const card = useCard();
  const router = useRouter();
  const { waiting, refresh } = useRevision();
  const { data, error, reload } = useApi<ConceptDetail>(`/concepts/${id}`);
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false); // the sheet with what to do next
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [result, setResult] = useState<{ remembered: boolean; days: number } | null>(null); // once it is revised, with the days until it comes back

  // With nothing left to revise, the list of what is left is skipped on the way back.
  const leave = () => router.dismissTo("/discoveries");

  async function answer(remembered: boolean) {
    setBusy(remembered ? "yes" : "no");
    setProblem(null);
    try {
      const done = await api<{ days: number }>(`/concepts/${id}/revision`, "POST", { remembered });
      Notifications.dismissAllNotificationsAsync().catch(() => {});
      await refresh();
      finished();
      setResult({ remembered, days: done.days });
      setAsking(true);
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
  const empty = concept.shortDescription === "" && timeline.length === 0 && connections.length === 0;
  const next = waiting.find((topic) => topic.id !== id);
  const goOn = next ? () => router.replace(`/revise/${next.id}`) : leave;
  const nextTitle = next ? "Revise the next topic" : "Done";

  const notes = open && !empty && (
    <>
      {concept.shortDescription !== "" && (
        <View style={[card, { padding: 18 }]}>
          <Txt size={16} style={{ lineHeight: 26 }}>{concept.shortDescription}</Txt>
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
    </>
  );

  const back = result && `It comes back ${result.days === 1 ? "tomorrow" : `in ${result.days} days`}.`;
  const closeSheet = () => setAsking(false);

  return (
    <>
      <StackScreen title="Revise">
        <View style={{ gap: 6 }}>
          <Title size={40}>{concept.title}</Title>
          <Txt tone="soft">{result && !asking ? back : "What do you remember about it? Say it in your own words first."}</Txt>
        </View>
        {notes}
        {problem && <Notice alert>{problem}</Notice>}
        {result && !asking ? (
          <View style={{ gap: 10 }}>
            <Button look="primary" title={nextTitle} onPress={goOn} />
            {!open && !empty && <Button look="quiet" title="Open my notes" onPress={() => setOpen(true)} />}
            {open && <Button look="quiet" title="Open the topic" onPress={() => router.push(`/concept/${id}`)} />}
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Button look="primary" style={{ flex: 1 }} title="I remembered it" busy={busy === "yes"} disabled={busy !== null} onPress={() => answer(true)} />
              <Button style={{ flex: 1 }} title="Not quite" busy={busy === "no"} disabled={busy !== null} onPress={() => answer(false)} />
            </View>
            {!open && !empty && <Button look="quiet" title="Check my notes first" onPress={() => setOpen(true)} />}
          </View>
        )}
      </StackScreen>
      <BottomSheet open={asking} label="What next?" onClose={closeSheet}>
        <View style={{ gap: 4 }}>
          <Title size={30}>{result?.remembered ? "Well remembered" : "No problem"}</Title>
          <Txt tone="soft">{result?.remembered ? back : `${back} ${empty ? "You haven’t written anything about it yet." : "Do you want to read your notes now?"}`}</Txt>
        </View>
        <View style={{ gap: 10 }}>
          {result && !result.remembered && (
            <Button
              look="primary"
              title={empty ? "Write about it" : "Open my notes"}
              onPress={() => {
                closeSheet();
                if (empty) router.push({ pathname: "/note", params: { concept: id, title: concept.title } });
                else setOpen(true);
              }}
            />
          )}
          <Button look={result?.remembered ? "primary" : "secondary"} title={nextTitle} onPress={goOn} />
          {next && <Txt size={13} tone="muted" style={{ textAlign: "center" }}>{`Next is ${next.title}`}</Txt>}
        </View>
      </BottomSheet>
    </>
  );
}
