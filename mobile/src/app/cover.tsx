import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Check } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Cover } from "@/components/Dots";
import { PHOTO_BUTTONS, usePhotoPicker } from "@/components/Photos";
import { StackScreen } from "@/components/Screen";
import { Heading, Loading, Notice, Txt } from "@/components/ui";
import { api, type ConceptDetail, imageSource, useApi } from "@/lib/api";
import { DOT_SET } from "@/lib/halftone";
import { uploadPhoto } from "@/lib/photos";
import { useColor } from "@/lib/theme";
import { done, tick } from "@/lib/touch";
import { useAction } from "@/lib/use-action";

const GAP = 10;

/** Chooses the picture at the top of a topic's page, which is also the one on its card. */
export default function CoverPicker() {
  const color = useColor();
  const router = useRouter();
  const { concept: id } = useLocalSearchParams<{ concept: string }>();
  const { data, error, reload } = useApi<ConceptDetail>(`/concepts/${id}`);
  const { busy, error: failed, run } = useAction();
  const window = useWindowDimensions().width;
  const [room, setRoom] = useState(window - 40); // on an iPad the sheet is narrower than the screen
  const width = Math.floor((room - 2 * GAP) / 3);

  async function use(change: () => Promise<unknown>) {
    if (busy || !(await run(change))) return;
    done();
    router.back();
  }
  const choose = (cover: string) => {
    tick();
    use(() => api(`/concepts/${id}/cover`, "POST", { cover }));
  };
  const { problem, add } = usePhotoPicker(1, ([photo]) => use(() => uploadPhoto(id, photo, null, true)));

  if (!data) {
    return (
      <StackScreen title="Header image" sheet>
        <Loading error={error} retry={reload} />
      </StackScreen>
    );
  }
  const { concept, timeline } = data;
  const inNotes = timeline.flatMap((entry) => entry.images);
  const images = [...(concept.coverOnly ? [concept.coverOnly] : []), ...inNotes];
  // With nothing chosen it is the newest image, or the pattern when there is none.
  const current = concept.cover ?? concept.image ?? "dots";

  const option = (key: string, label: string, width: number, height: number, picture: ReactNode) => {
    const on = key === current;
    return (
      <Pressable key={key} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked: on, disabled: busy }} disabled={busy} onPress={() => choose(key)} style={({ pressed }) => ({ width, height, overflow: "hidden", borderRadius: 16, backgroundColor: color.raised, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
        {picture}
        {on && (
          <View style={[StyleSheet.absoluteFill, { alignItems: "flex-end", borderRadius: 16, borderWidth: 3, borderColor: color.accent, padding: 6 }]}>
            <View style={{ width: 24, height: 24, alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: color.fill }}>
              <Check color={color.onFill} size={15} />
            </View>
          </View>
        )}
      </Pressable>
    );
  };
  const pattern = (key: string, label: string, dots: string | null) => option(key, label, width, width, <Cover topic={{ ...concept, image: null, dots }} width={width} height={width} gap={8} />);

  return (
    <StackScreen title="Header image" sheet>
      {(failed || problem) && <Notice alert>{failed ?? problem}</Notice>}
      <View onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout.width)} style={{ flexDirection: "row", gap: GAP }}>
        {PHOTO_BUTTONS.map(({ from, label, Icon }) => (
          <Pressable key={from} accessibilityRole="button" accessibilityLabel={label} disabled={busy} onPress={() => add(from)} style={({ pressed }) => ({ flex: 1, minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, borderRadius: 26, backgroundColor: color.tint, opacity: pressed || busy ? 0.6 : 1 })}>
            <Icon color={color.accent} size={20} />
            <Txt bold tone="accent">{label}</Txt>
          </Pressable>
        ))}
      </View>
      {busy && <Txt tone="muted" accessibilityLiveRegion="polite">Changing the image…</Txt>}
      {images.length > 0 && (
        <View>
          <Heading>Photos</Heading>
          <ScrollView horizontal accessibilityRole="radiogroup" showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: GAP, paddingHorizontal: 20 }}>
            {images.map((image, i) => option(image, `Image ${i + 1}`, 148, 108, <Image source={imageSource(image)} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />))}
          </ScrollView>
        </View>
      )}
      <View>
        <Heading>Dots</Heading>
        <View accessibilityRole="radiogroup" accessibilityLabel="Dots" style={{ flexDirection: "row", flexWrap: "wrap", gap: GAP }}>
          {pattern("dots", "This topic’s own dots", null)}
          {DOT_SET.map(({ id, name }) => pattern(`dots:${id}`, name, id))}
        </View>
      </View>
    </StackScreen>
  );
}
