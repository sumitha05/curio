import { X } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { useApi } from "@/lib/api";
import { cleanTags } from "@/lib/tags";
import { font, makeStyles, useColor } from "@/lib/theme";
import { Label, Txt } from "./ui";

/** Tags as chips, with the ones already in use suggested while adding one. `bare` leaves out the label, which is still read aloud, and `plain` the box. */
export function TagField({ tags, onChange, bare, plain, autoFocus }: { tags: string[]; onChange: (tags: string[]) => void; bare?: boolean; plain?: boolean; autoFocus?: boolean }) {
  const color = useColor();
  const styles = useStyles();
  const { data: known = [] } = useApi<string[]>("/tags");
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const typed = text.replace(/^#/, "").trim().toLowerCase();
  const suggestions = known.filter((tag) => !tags.includes(tag) && tag.toLowerCase().includes(typed)).slice(0, 6);
  function add(...added: string[]) {
    onChange(cleanTags([...tags, ...added], [...tags, ...known]));
    setText("");
  }
  return (
    <View style={{ gap: 8 }}>
      {!bare && <Label optional>Tags</Label>}
      <View style={[styles.box, plain && styles.plain, !plain && focused && { borderColor: color.accent }]}>
        {tags.map((tag) => (
          <View key={tag} style={styles.tag}>
            <Txt size={14}>#{tag}</Txt>
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove tag ${tag}`} hitSlop={6} onPress={() => onChange(tags.filter((other) => other !== tag))} style={styles.remove}>
              <X color={color.muted} size={14} />
            </Pressable>
          </View>
        ))}
        <TextInput
          accessibilityLabel="Add a tag"
          autoFocus={autoFocus}
          value={text}
          placeholder={tags.length === 0 ? "Add tags" : "Add another"}
          placeholderTextColor={color.muted}
          cursorColor={color.accent}
          autoCapitalize="none"
          returnKeyType="done"
          submitBehavior={typed ? "submit" : "blurAndSubmit"}
          onChangeText={(value) => (value.includes(",") ? add(...value.split(",")) : setText(value))}
          onSubmitEditing={() => typed && add(text)}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            if (typed) add(text);
          }}
          style={[styles.input, plain && { paddingHorizontal: tags.length > 0 ? 4 : 0 }]}
        />
      </View>
      {focused && suggestions.length > 0 && (
        // Part of the field, so the keyboard stays open for adding more.
        <View onTouchEnd={(event) => event.stopPropagation()} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {suggestions.map((tag) => (
            <Pressable key={tag} accessibilityRole="button" accessibilityLabel={`Add tag ${tag}`} hitSlop={4} onPress={() => add(tag)} style={styles.suggestion}>
              <Txt size={14} tone="soft">#{tag}</Txt>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    box: { minHeight: 50, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, borderRadius: 14, borderWidth: 2, borderColor: "transparent", backgroundColor: color.field, paddingHorizontal: 6, paddingVertical: 4 },
    plain: { minHeight: 40, borderWidth: 0, borderRadius: 0, backgroundColor: "transparent", paddingHorizontal: 0, paddingVertical: 0 },
    tag: { minHeight: 36, flexDirection: "row", alignItems: "center", borderRadius: 18, backgroundColor: color.tint, paddingLeft: 12 },
    remove: { width: 32, height: 36, alignItems: "center", justifyContent: "center" },
    input: { flexGrow: 1, minWidth: 110, minHeight: 40, paddingHorizontal: 8, paddingVertical: 0, fontFamily: font.body, fontSize: 15, color: color.ink },
    suggestion: { minHeight: 40, justifyContent: "center", borderRadius: 20, paddingHorizontal: 14, backgroundColor: color.raised },
  }),
);
