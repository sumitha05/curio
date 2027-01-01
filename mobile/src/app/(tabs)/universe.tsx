import { useLocalSearchParams, useRouter } from "expo-router";
import { Users } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, StyleSheet, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BrainMap } from "@/components/BrainMap";
import { MatchList } from "@/components/ConceptPicker";
import { EmptyBrain } from "@/components/EmptyBrain";
import { RecapBanner } from "@/components/RecapBanner";
import { IconButton } from "@/components/Screen";
import { TopicSheet } from "@/components/TopicSheet";
import { Button, Field, Loading, Notice, Title, Txt } from "@/components/ui";
import { api, type Graph, messageFor, type Orbit, useApi } from "@/lib/api";
import { mainTopics } from "@/lib/in-view";
import { randomTopic } from "@/lib/random-topic";
import { useAction } from "@/lib/use-action";
import { useRecapNews } from "@/lib/recap";
import { useTabBarSpace } from "@/lib/tab-bar";
import { findable } from "@/lib/tags";
import { makeStyles, useColor } from "@/lib/theme";
import { done } from "@/lib/touch";

export default function Universe() {
  const styles = useStyles();
  const color = useColor();
  const tabBarSpace = useTabBarSpace();
  const insets = useSafeAreaInsets();
  const { data, error, reload } = useApi<Graph>("/universe");
  const { data: orbit } = useApi<Orbit>("/orbit");
  const recap = useRecapNews();
  const clearing = useAction();
  const keeping = useAction();
  const [selection, setSelection] = useState<{ id: string } | null>(null); // a new object each time, so choosing it again brings it back to the front
  const [covered, setCovered] = useState(0); // how much of the map the sheet covers
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const matches = q ? (data?.concepts ?? []).filter((c) => findable(c, q)).slice(0, 6) : [];
  const main = useMemo(() => data && mainTopics(data.concepts, data.relationships), [data]);
  const selected = data?.concepts.find((c) => c.id === selection?.id);

  const select = useCallback((id: string | null) => setSelection(id ? { id } : null), []);
  const close = useCallback(() => setSelection(null), []);
  function goTo(id: string) {
    setSelection({ id });
    setQuery("");
    Keyboard.dismiss();
  }

  // Something was just saved: once the map knows it, its dot flies into the brain, and then it opens.
  const { added } = useLocalSearchParams<{ added?: string }>();
  const router = useRouter();
  const still = useReducedMotion();
  const [landed, setLanded] = useState(0);
  const arriving = added && data?.concepts.some((c) => c.id === added) ? added : null;
  useEffect(() => {
    if (!added) return;
    setSelection(null);
    reload();
  }, [added, reload]);
  const land = useCallback(() => {
    if (!arriving) return;
    done();
    setLanded((count) => count + 1);
    router.setParams({ added: undefined });
    setTimeout(() => setSelection({ id: arriving }), 500);
  }, [arriving, router]);
  useEffect(() => {
    if (arriving && still) land();
  }, [arriving, still, land]);

  const lastRandom = useRef<string | null>(null);
  function openRandom() {
    lastRandom.current = randomTopic(data?.concepts ?? [], lastRandom.current);
    if (lastRandom.current) goTo(lastRandom.current);
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={{ zIndex: 1, gap: 10, paddingHorizontal: 20, paddingTop: insets.top + 12, paddingBottom: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Title style={{ flex: 1 }}>Brain</Title>
          <IconButton label="Visit other brains" onPress={() => router.push("/people")}>
            <Users color={color.accent} size={23} />
          </IconButton>
        </View>
        {data && data.concepts.length > 0 && (
          <View>
            <Field accessibilityLabel="Find a concept" placeholder="Find a concept or #tag" value={query} onChangeText={setQuery} autoCorrect={false} />
            {matches.length > 0 && (
              <View style={styles.matches}>
                <MatchList matches={matches.map((m) => ({ ...m, shortDescription: m.tags.map((tag) => `#${tag}`).join(" ") }))} onPick={(match) => goTo(match.id)} />
              </View>
            )}
          </View>
        )}
        {main && !q && !selection && !recap.news && <Txt size={13} tone="muted">{`Showing the ${main.size} most connected of ${data!.concepts.length} topics. Search to reach any other.`}</Txt>}
        {data && error ? <Notice alert>{messageFor(error)}</Notice> : null}
        {data?.concepts.some((c) => c.isSample) && !q && !selection && (
          <View style={styles.examples}>
            <Txt size={14} tone="soft" style={{ flex: 1, lineHeight: 20 }}>{clearing.error ?? keeping.error ?? "These are examples to start with."}</Txt>
            <Button look="quiet" title="Keep" busy={keeping.busy} disabled={clearing.busy} onPress={() => keeping.run(() => api("/samples", "PATCH", {})).then((ok) => void (ok && reload()))} style={{ minHeight: 40, paddingHorizontal: 12 }} />
            <Button look="tinted" title="Remove" busy={clearing.busy} disabled={keeping.busy} onPress={() => clearing.run(() => api("/samples", "DELETE")).then((ok) => void (ok && reload()))} style={{ minHeight: 40, paddingHorizontal: 16 }} />
          </View>
        )}
        {recap.news && !q && !selection && <RecapBanner news={recap.news} onOpen={() => router.push(`/recap/${recap.news!.period}`)} onDismiss={recap.dismiss} />}
      </View>
      {!data && (
        <View style={{ padding: 20 }}>
          <Loading error={error} retry={reload} />
        </View>
      )}
      {data?.concepts.length === 0 && <EmptyBrain tint={data.brain.color} space={tabBarSpace} onChange={reload} />}
      {data && data.concepts.length > 0 && <BrainMap graph={data} orbit={orbit?.people} onVisit={(handle) => router.push(`/person/${handle}`)} space={tabBarSpace} selection={selection} covered={covered} onSelect={select} onBrainTap={openRandom} landed={landed} onLand={arriving && !still ? land : null} />}
      {data && <TopicSheet graph={data} selected={selected} onGo={goTo} onStarted={reload} onClose={close} onHeight={setCovered} />}
    </View>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    examples: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8, paddingLeft: 16, paddingRight: 8, borderRadius: 18, backgroundColor: color.raised },
    matches: { position: "absolute", top: "100%", left: 0, right: 0, marginTop: 4 },
  }),
);
