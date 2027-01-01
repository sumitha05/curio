import { Bold, Check, Code, Heading1, Heading2, Heading3, Italic, KeyboardOff, Link, List, ListOrdered, ListTodo, type LucideIcon, Mic, Quote, SquareCode, Strikethrough, Underline, X } from "lucide-react-native";
import { type RefObject, useState } from "react";
import { Keyboard, Pressable, ScrollView, StyleSheet, View } from "react-native";
import type { EnrichedTextInputInstance, OnChangeStateEvent } from "react-native-enriched-html";
import { makeStyles, useColor } from "@/lib/theme";
import { PHOTO_BUTTONS } from "./Photos";
import { IconButton } from "./Screen";
import { Field } from "./ui";

type Selection = { start: number; end: number; text: string };
type Tool = { label: string; Icon: LucideIcon; state: Exclude<keyof OnChangeStateEvent, "alignment" | "customStyle">; run: (editor: EnrichedTextInputInstance) => void };

const TOOLS: Tool[] = [
  { label: "Heading 1", Icon: Heading1, state: "h1", run: (e) => e.toggleH1() },
  { label: "Heading 2", Icon: Heading2, state: "h2", run: (e) => e.toggleH2() },
  { label: "Heading 3", Icon: Heading3, state: "h3", run: (e) => e.toggleH3() },
  { label: "Bold", Icon: Bold, state: "bold", run: (e) => e.toggleBold() },
  { label: "Italic", Icon: Italic, state: "italic", run: (e) => e.toggleItalic() },
  { label: "Underline", Icon: Underline, state: "underline", run: (e) => e.toggleUnderline() },
  { label: "Strikethrough", Icon: Strikethrough, state: "strikeThrough", run: (e) => e.toggleStrikeThrough() },
  { label: "Checklist", Icon: ListTodo, state: "checkboxList", run: (e) => e.toggleCheckboxList(false) },
  { label: "Bulleted list", Icon: List, state: "unorderedList", run: (e) => e.toggleUnorderedList() },
  { label: "Numbered list", Icon: ListOrdered, state: "orderedList", run: (e) => e.toggleOrderedList() },
  { label: "Quote", Icon: Quote, state: "blockQuote", run: (e) => e.toggleBlockQuote() },
  { label: "Code", Icon: Code, state: "inlineCode", run: (e) => e.toggleInlineCode() },
  { label: "Code block", Icon: SquareCode, state: "codeBlock", run: (e) => e.toggleCodeBlock() },
];

/** The formatting bar above the keyboard. Adding a link turns it into a box for the address. */
export function NoteToolbar({ editor, state, selection, onPhoto, onSpeak, speaking, onUse }: { editor: RefObject<EnrichedTextInputInstance | null>; state: OnChangeStateEvent | null; selection: RefObject<Selection>; onPhoto: (from: "camera" | "gallery") => void; onSpeak: () => void; speaking: boolean; onUse: () => void }) {
  const color = useColor();
  const styles = useStyles();
  const [link, setLink] = useState<{ at: Selection; url: string } | null>(null);

  function addLink() {
    if (!link) return;
    const typed = link.url.trim();
    if (typed && editor.current) {
      const url = /^[a-z][a-z\d+.-]*:/i.test(typed) ? typed : `https://${typed}`;
      editor.current.setLink(link.at.start, link.at.end, link.at.text || typed, url);
      onUse();
    }
    setLink(null);
    editor.current?.focus();
  }

  if (link) {
    return (
      <View style={styles.bar}>
        <Field autoFocus accessibilityLabel="Link address" placeholder="Paste or type a link" value={link.url} onChangeText={(url) => setLink({ ...link, url })} autoCapitalize="none" autoCorrect={false} keyboardType="url" returnKeyType="done" submitBehavior="submit" onSubmitEditing={addLink} style={{ flex: 1, minHeight: 44, marginLeft: 8 }} />
        <IconButton label="Add link" onPress={addLink}>
          <Check color={color.accent} size={22} />
        </IconButton>
        <IconButton
          label="Cancel link"
          onPress={() => {
            setLink(null);
            editor.current?.focus();
          }}
        >
          <X color={color.muted} size={22} />
        </IconButton>
      </View>
    );
  }
  return (
    <View style={styles.bar}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={{ alignItems: "center", paddingHorizontal: 6 }}>
        <Item label={speaking ? "Stop listening" : "Speak your note"} Icon={Mic} on={speaking} onPress={onSpeak} />
        {PHOTO_BUTTONS.map(({ from, label, Icon }) => (
          <Item key={from} label={label} Icon={Icon} onPress={() => onPhoto(from)} />
        ))}
        <View style={styles.divider} />
        {TOOLS.map(({ label, Icon, state: name, run }) => (
          <Item
            key={label}
            label={label}
            Icon={Icon}
            on={state?.[name].isActive ?? false}
            off={state?.[name].isBlocking}
            onPress={() => {
              if (!editor.current) return;
              run(editor.current);
              onUse();
            }}
          />
        ))}
        <Item label="Link" Icon={Link} on={state?.link.isActive ?? false} off={state?.link.isBlocking} onPress={() => setLink({ at: selection.current, url: "" })} />
      </ScrollView>
      <View style={styles.end}>
        <Item label="Hide keyboard" Icon={KeyboardOff} onPress={() => Keyboard.dismiss()} />
      </View>
    </View>
  );
}

function Item({ label, Icon, on, off, onPress }: { label: string; Icon: LucideIcon; on?: boolean; off?: boolean; onPress: () => void }) {
  const color = useColor();
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on, disabled: off }} disabled={off} onPress={onPress} style={({ pressed }) => [styles.item, on && { backgroundColor: color.tint }, pressed && { backgroundColor: color.chip }, off && { opacity: 0.35 }]}>
      <Icon color={on ? color.accent : color.soft} size={21} />
    </Pressable>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    bar: { minHeight: 54, flexDirection: "row", alignItems: "center", backgroundColor: color.bar },
    item: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 12 },
    divider: { width: 1, height: 24, marginHorizontal: 6, backgroundColor: color.line },
    end: { borderLeftWidth: 1, borderLeftColor: color.chip, paddingHorizontal: 4 },
  }),
);
