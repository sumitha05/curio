import { type ReactNode, useEffect, useState } from "react";
import { Pressable, View, StyleSheet } from "react-native";
import { api, type ConceptSummary } from "@/lib/api";
import { makeStyles, useColor } from "@/lib/theme";
import { TypeBadge } from "./Badges";
import { Field, Txt } from "./ui";

/** Saved concepts whose title contains the query, a moment after typing stops. `byTag` looks at tags too. */
export function useMatches(query: string, { excludeId, byTag }: { excludeId?: string; byTag?: boolean } = {}) {
  const [result, setResult] = useState<{ q: string; matches: ConceptSummary[] } | null>(null);
  const q = query.trim();
  useEffect(() => {
    if (q.length < 2) return;
    let live = true;
    const timer = setTimeout(() => {
      api<ConceptSummary[]>(`/search?q=${encodeURIComponent(q)}${byTag ? "&tags=1" : ""}`)
        .then((matches) => live && setResult({ q, matches }))
        .catch(() => {}); // suggestions are only a help: saving still works without them
    }, 200);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q, byTag]);
  if (q.length < 2 || !result) return null;
  return result.matches.filter((m) => m.id !== excludeId);
}

export function MatchList({ matches, onPick }: { matches: ConceptSummary[]; onPick: (match: ConceptSummary) => void }) {
  const color = useColor();
  const styles = useStyles();
  return (
    <View style={styles.list}>
      {matches.map((match) => (
        <Pressable key={match.id} accessibilityRole="button" onPress={() => onPick(match)} style={({ pressed }) => [styles.match, pressed && { backgroundColor: color.chip }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Txt bold style={{ flexShrink: 1 }}>{match.title}</Txt>
            <TypeBadge status={match.status} />
          </View>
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
  const styles = useStyles();
  return (
    <View style={[styles.picked, large && { minHeight: 56 }]}>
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
  const matches = useMatches(query, { excludeId, byTag: true });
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
      <Field accessibilityLabel={label} value={query} onChangeText={setQuery} placeholder="Search your topics or #tags" autoCorrect={false} />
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
    list: { borderRadius: 14, overflow: "hidden", backgroundColor: color.field },
    match: { minHeight: 48, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 8 },
    picked: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 14, backgroundColor: color.field, paddingHorizontal: 14 },
  }),
);
