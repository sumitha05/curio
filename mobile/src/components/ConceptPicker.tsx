import { type ReactNode, useEffect, useState } from "react";
import { Pressable, View, StyleSheet } from "react-native";
import { api, type ConceptMatch } from "@/lib/api";
import { makeStyles, useColor } from "@/lib/theme";
import { Field, Txt } from "./ui";

/** Saved concepts whose title contains the query, a moment after typing stops. */
export function useMatches(query: string, excludeId?: string) {
  const [result, setResult] = useState<{ q: string; matches: ConceptMatch[] } | null>(null);
  const q = query.trim();
  useEffect(() => {
    if (q.length < 2) return;
    let live = true;
    const timer = setTimeout(() => {
      api<ConceptMatch[]>(`/search?q=${encodeURIComponent(q)}`)
        .then((matches) => live && setResult({ q, matches }))
        .catch(() => {}); // suggestions are only a help: saving still works without them
    }, 200);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q]);
  if (q.length < 2 || !result) return null;
  return result.matches.filter((m) => m.id !== excludeId);
}

export function MatchList({ matches, onPick }: { matches: ConceptMatch[]; onPick: (match: ConceptMatch) => void }) {
  const color = useColor();
  const styles = useStyles();
  return (
    <View style={styles.list}>
      {matches.map((match) => (
        <Pressable key={match.id} accessibilityRole="button" onPress={() => onPick(match)} style={({ pressed }) => [styles.match, pressed && { backgroundColor: color.chip }]}>
          <Txt bold>{match.title}</Txt>
          {match.shortDescription !== "" && (
            <Txt size={13} tone="muted" numberOfLines={1}>
              {match.shortDescription}
            </Txt>
          )}
        </Pressable>
      ))}
    </View>
  );
}

export function Picked({ title, onChange, large }: { title: ReactNode; onChange: () => void; large?: boolean }) {
  const color = useColor();
  const styles = useStyles();
  return (
    <View style={[styles.picked, large && { minHeight: 56, borderColor: color.accent }]}>
      <Txt bold size={large ? 19 : 15} numberOfLines={1} style={{ flex: 1 }}>
        {title}
      </Txt>
      <Pressable accessibilityRole="button" onPress={onChange} hitSlop={12} style={{ paddingVertical: 10 }}>
        <Txt tone="muted">Change</Txt>
      </Pressable>
    </View>
  );
}

type Value = { id: string; title: string } | null;

export function ConceptPicker({ value, onChange, excludeId, label }: { value: Value; onChange: (value: Value) => void; excludeId?: string; label: string }) {
  const [query, setQuery] = useState("");
  const matches = useMatches(query, excludeId);
  if (value) {
    return (
      <Picked
        title={value.title}
        onChange={() => {
          setQuery("");
          onChange(null);
        }}
      />
    );
  }
  return (
    <View style={{ gap: 6 }}>
      <Field accessibilityLabel={label} value={query} onChangeText={setQuery} placeholder="Search your concepts" autoCorrect={false} />
      {matches?.length === 0 && (
        <Txt size={13} tone="muted">
          No saved concept matches.
        </Txt>
      )}
      {matches && matches.length > 0 && <MatchList matches={matches} onPick={onChange} />}
    </View>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    list: { borderRadius: 14, borderWidth: 1, borderColor: color.line, overflow: "hidden", backgroundColor: color.panel },
    match: { minHeight: 48, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 8 },
    picked: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.raised, paddingHorizontal: 14 },
  }),
);
