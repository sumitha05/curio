import { Image, View } from "react-native";
import { imageSource } from "@/lib/api";
import { isYear, monthName, plural, type Recap } from "@/lib/recap";
import { DotArt, Fade } from "./Dots";
import { RecapDots } from "./RecapDots";
import { type Author, CARD_WIDTH, CardFoot, type CardStyle, CardWords, SHAPES } from "./ShareCard";

/** A whole recap as one picture to share. */
export function RecapCard({ recap, author, look }: { recap: Recap; author: Author; look: CardStyle }) {
  const year = isYear(recap.period);
  const photo = recap.star?.image ?? recap.shown.find((topic) => topic.image)?.image ?? recap.photos[0];
  const numbers = ([[recap.topics, "new topic"], [recap.notes, "note"], [recap.connections, "connection"]] as const).filter(([count]) => count > 0);
  return (
    <View style={{ width: CARD_WIDTH, height: SHAPES.story, backgroundColor: look.back }}>
      <View style={{ position: "absolute", left: 0, top: 0, opacity: photo ? 1 : 0.55 }}>
        {photo ? <Image source={imageSource(photo)} resizeMode="cover" fadeDuration={0} style={{ width: CARD_WIDTH, height: 230, opacity: 0.7 }} /> : <DotArt words={recap.period} form={year ? "burst" : "ripple"} width={CARD_WIDTH} height={170} gap={11} color={look.dots} />}
        <Fade into={look.back} from={photo ? 0 : 10} />
      </View>
      <View style={{ flex: 1, justifyContent: "space-between", padding: 26, paddingTop: 44 }}>
        <View>
          <CardWords display size={year ? 96 : 64} lines={1} color={look.ink}>{year ? recap.period : monthName(recap.period)}</CardWords>
          <CardWords bold size={16} color={look.soft}>{year ? "My year of curiosity" : `My month of curiosity, ${recap.period.slice(0, 4)}`}</CardWords>
        </View>
        <View style={{ flexDirection: "row", gap: 26 }}>
          {numbers.map(([count, name]) => (
            <View key={name}>
              <CardWords display size={54} color={look.ink}>{String(count)}</CardWords>
              <CardWords size={13.5} color={look.soft}>{count === 1 ? name : `${name}s`}</CardWords>
            </View>
          ))}
        </View>
        <RecapDots period={recap.period} parts={recap.parts} rows={6} width={year ? CARD_WIDTH - 52 : 210} color={look.dots} />
        <View style={{ gap: 6 }}>
          {recap.star && (
            <View>
              <CardWords size={13.5} color={look.soft}>Went deepest into</CardWords>
              <CardWords display size={30} lines={1} color={look.ink}>{recap.star.title}</CardWords>
            </View>
          )}
          <CardWords size={13.5} lines={1} color={look.soft}>{recap.tags.length > 0 ? recap.tags.slice(0, 3).map(({ tag }) => `#${tag}`).join("  ") : `Curious on ${plural(recap.days, "day")}`}</CardWords>
        </View>
        <CardFoot author={author} look={look} />
      </View>
    </View>
  );
}
