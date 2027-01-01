import { type ReactNode, type RefObject, useState } from "react";
import { Image, type ImageURISource, type ViewInstance, Text, View } from "react-native";
import { avatarSource } from "@/lib/api";
import { inkOn } from "@/lib/color";
import { DOT_SET } from "@/lib/halftone";
import { font, useColor } from "@/lib/theme";
import { DotArt, Fade } from "./Dots";
import { Logo } from "./Logo";

// Pictures to share. They are always laid out at this width and look the same on every phone and in both themes.
export const CARD_WIDTH = 360;
export const SHAPES = { post: 450, story: 640 };
export type Shape = keyof typeof SHAPES;

export type CardStyle = { id: string; name: string; back: string; ink: string; soft: string; dots: string };
export const NIGHT: CardStyle = { id: "night", name: "Night", back: "#0d1017", ink: "#ffffff", soft: "#b3bccb", dots: "#a3b4ff" };
export const BLUE: CardStyle = { id: "blue", name: "Curio blue", back: "#3450c4", ink: "#ffffff", soft: "#d5dcf3", dots: "#ffffff" };
const PAPER: CardStyle = { id: "paper", name: "Paper", back: "#f3f4f7", ink: "#141922", soft: "#566074", dots: "#2a42aa" };

/** The looks a card can have. Someone with a brain colour of their own gets that one too. */
export function cardStyles(brainColor: string | null): CardStyle[] {
  if (!brainColor) return [NIGHT, BLUE, PAPER];
  const ink = inkOn(brainColor);
  return [NIGHT, BLUE, PAPER, { id: "own", name: "Brain colour", back: brainColor, ink, soft: `${ink}cc`, dots: ink }];
}

export type Author = { name: string; handle: string; avatar: string | null };

/** What is shared, shown at a size that fits. `card` is what the picture is taken of. */
export function CardPreview({ card, height, scale, label, children }: { card: RefObject<ViewInstance | null>; height: number; scale: number; label: string; children: ReactNode }) {
  const color = useColor();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ alignSelf: "center", width: CARD_WIDTH * scale, height: height * scale, overflow: "hidden", borderRadius: 24, boxShadow: `0 0 0 1px ${color.line}` }}>
      <View ref={card} collapsable={false} style={{ width: CARD_WIDTH, height, transformOrigin: "top left", transform: [{ scale }] }}>{children}</View>
    </View>
  );
}

const Words = ({ size, color, bold, display, lines, children }: { size: number; color: string; bold?: boolean; display?: boolean; lines?: number; children: ReactNode }) => (
  <Text allowFontScaling={false} numberOfLines={lines} style={{ fontFamily: display ? font.display : bold ? font.bold : font.body, fontSize: size, lineHeight: Math.round(size * (display ? 1.08 : 1.4)), letterSpacing: display ? 0.8 : 0, color }}>{children}</Text>
);
export { Words as CardWords };

/** Who it is from, and Curio's mark. */
export function CardFoot({ author, look }: { author: Author; look: CardStyle }) {
  const art = DOT_SET.find(({ id }) => id === author.avatar);
  const photo = avatarSource(author.avatar);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      {author.name !== "" && (
        <>
          <View style={{ width: 38, height: 38, overflow: "hidden", borderRadius: 19, backgroundColor: `${look.dots}26` }}>
            {photo ? <Image source={photo} resizeMode="cover" style={{ width: 38, height: 38 }} /> : <DotArt words={art?.words ?? (author.handle || "someone")} form={art?.form} width={38} height={38} gap={5} color={look.dots} />}
          </View>
          <View style={{ flex: 1 }}>
            <Words bold size={15} lines={1} color={look.ink}>{author.name}</Words>
            {author.handle !== "" && <Words size={12.5} lines={1} color={look.soft}>{`@${author.handle}`}</Words>}
          </View>
        </>
      )}
      {author.name === "" && <View style={{ flex: 1 }} />}
      <Logo size={22} color={look.ink} />
      <View style={{ marginLeft: -3 }}>
        <Words display size={25} color={look.ink}>Curio</Words>
      </View>
    </View>
  );
}

const SIZES = [25, 21, 18, 15.5, 13.5];

/** Text as big as fits, and cut off at the end when it is still too long at the smallest size. */
function Fitted({ text, color, onCut }: { text: string; color: string; onCut: (cut: boolean) => void }) {
  const [room, setRoom] = useState(0);
  const [step, setStep] = useState(0);
  const [settled, setSettled] = useState(false);
  const size = SIZES[step];
  const line = Math.round(size * 1.45);
  const last = step === SIZES.length - 1;
  return (
    <View style={{ flex: 1, overflow: "hidden" }} onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout.height)}>
      {room > 0 && (
        <View style={{ position: "absolute", left: 0, right: 0, top: 0 }} onLayout={({ nativeEvent }) => {
          if (settled) return;
          const fits = nativeEvent.layout.height <= room + 1;
          if (!fits && !last) return setStep(step + 1);
          setSettled(true);
          onCut(!fits);
        }}>
          <Text key={step} allowFontScaling={false} numberOfLines={settled && last ? Math.floor((room + 1) / line) : undefined} style={{ fontFamily: font.body, fontSize: size, lineHeight: line, color }}>{text}</Text>
        </View>
      )}
    </View>
  );
}

/** One note as a picture: its topic, what was written, and who wrote it. */
export function NoteCard({ topic, text, photo, author, look, shape, onCut }: { topic: { title: string; dots?: string | null }; text: string; photo: ImageURISource | null; author: Author; look: CardStyle; shape: Shape; onCut: (cut: boolean) => void }) {
  const height = SHAPES[shape];
  const chosen = DOT_SET.find(({ id }) => id === topic.dots);
  const top = text === "" ? height - 150 : shape === "story" ? (photo ? 300 : 240) : photo ? 190 : 150;
  const title = topic.title.length <= 14 ? 50 : topic.title.length <= 30 ? 40 : 30;
  return (
    <View style={{ width: CARD_WIDTH, height, backgroundColor: look.back }}>
      <View style={{ position: "absolute", left: 0, right: 0, top: 0, height: top }}>
        {photo ? <Image source={photo} resizeMode="cover" fadeDuration={0} style={{ width: CARD_WIDTH, height: top }} /> : <DotArt words={chosen?.words ?? topic.title} form={chosen?.form} width={CARD_WIDTH} height={top} gap={11} color={look.dots} />}
        <Fade into={look.back} from={35} />
      </View>
      <View style={{ flex: 1, gap: 12, padding: 24, paddingTop: top - 54 }}>
        <Words display size={title} lines={3} color={look.ink}>{topic.title}</Words>
        {text === "" ? <View style={{ flex: 1 }} /> : <Fitted key={`${shape}-${text.length}`} text={text} color={look.ink} onCut={onCut} />}
        <CardFoot author={author} look={look} />
      </View>
    </View>
  );
}
