import { Pressable, StyleSheet, View } from "react-native";
import { color } from "@/lib/theme";
import { Label, Txt } from "./ui";

type Option<T> = { value: T; label: string; hint?: string };

/** A row of options where exactly one is on. */
export function Choice<T extends string | boolean>({ label, options, value, onChange }: { label: string; options: Option<T>[]; value: T; onChange: (value: T) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Label>{label}</Label>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.row}>
        {options.map((option) => {
          const on = option.value === value;
          return (
            <Pressable
              key={String(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => onChange(option.value)}
              style={[styles.option, on && { backgroundColor: color.accent }]}
            >
              <Txt bold size={14} tone={on ? "onAccent" : "muted"} style={{ textAlign: "center" }}>
                {option.label}
              </Txt>
              {option.hint && (
                <Txt size={12} tone={on ? "onAccentSoft" : "muted"} style={{ textAlign: "center" }}>
                  {option.hint}
                </Txt>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function TopicKind({ isMaster, onChange }: { isMaster: boolean; onChange: (isMaster: boolean) => void }) {
  return (
    <Choice
      label="Topic type"
      value={isMaster}
      onChange={onChange}
      options={[
        { value: true, label: "Master topic", hint: "Where an exploration starts" },
        { value: false, label: "Child topic", hint: "Found along the way" },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 4, borderRadius: 18, borderWidth: 1, borderColor: color.line, padding: 4, backgroundColor: color.panel },
  option: { flexGrow: 1, flexBasis: "40%", minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 14, paddingHorizontal: 8, paddingVertical: 8 },
});
