import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { X } from "lucide-react-native";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Pressable, useWindowDimensions, View, type ViewInstance } from "react-native";
import Animated, { cancelAnimation, Easing, interpolate, interpolateColor, scrollTo, type SharedValue, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { Brain } from "@/components/Brain";
import { CardTools } from "@/components/CardTools";
import { Cover } from "@/components/Dots";
import { RecapCard } from "@/components/RecapCard";
import { RecapDots, recapDotsHeight } from "@/components/RecapDots";
import { Breathing, Count, FilledIn, Gliding, Line, Opened, Page, Prints, Rise, SlowZoom } from "@/components/RecapParts";
import { IconButton, StackScreen } from "@/components/Screen";
import { BLUE, CARD_WIDTH, CardPreview, cardStyles, NIGHT, SHAPES } from "@/components/ShareCard";
import { Button, Loading, Title, Txt } from "@/components/ui";
import { type Me, useApi } from "@/lib/api";
import { type Pose, REST } from "@/lib/orbit";
import { isYear, markSeen, monthName, periodName, plural, previousName, type Recap, ZONE } from "@/lib/recap";
import { sharePicture } from "@/lib/share";
import { done, tap } from "@/lib/touch";
import { useAction } from "@/lib/use-action";

const VIOLET = "#2b1f63";

/** A month or a year, told in pages that are swiped or tapped through. */
export default function RecapPage() {
  const { period } = useLocalSearchParams<{ period: string }>();
  const { data, error, reload } = useApi<Recap>(`/recaps/${period}?zone=${ZONE}`);
  const { data: me, error: meError, reload: reloadMe } = useApi<Me>("/me");
  useEffect(() => {
    if (data) markSeen(data.period);
  }, [data]);
  if (data && me) return <Story recap={data} me={me} />;
  return (
    <StackScreen title={periodName(period)}>
      <Loading error={error ?? meError} retry={() => {
        reload();
        reloadMe();
      }} />
    </StackScreen>
  );
}

const TURN = { duration: 900, easing: Easing.bezier(0.45, 0.05, 0.15, 1) }; // from one page to the next

function Story({ recap, me }: { recap: Recap; me: Me }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const pose = useSharedValue<Pose>(REST);
  const card = useRef<ViewInstance>(null);
  const [at, setAt] = useState(0);
  const [reached, setReached] = useState(0); // the furthest page that was opened
  const [lookId, setLook] = useState("night");
  const share = useAction();
  const year = isYear(recap.period);
  const name = year ? recap.period : monthName(recap.period);
  const wide = width - 56;
  const close = () => (router.canGoBack() ? router.back() : router.replace("/universe"));

  const looks = cardStyles(me.brainColor);
  const look = looks.find(({ id }) => id === lookId) ?? looks[0];
  const scale = Math.min((width - 72) / CARD_WIDTH, (height - insets.top - insets.bottom - 270) / SHAPES.story);

  const list: { id: string; back: string; behind?: ReactNode; body: ReactNode }[] = [];
  const top = height * 0.58;

  list.push({
    id: "start",
    back: NIGHT.back,
    behind: <Breathing words={recap.period} form={year ? "burst" : "ripple"} width={width} height={height * 0.7} />,
    body: (
      <>
        <Rise style={{ alignItems: "center", paddingBottom: 30 }}>
          <Brain width={wide * 0.9} height={wide * 0.8} night={NIGHT.back} tint={me.brainColor} pose={pose} facing={null} onTap={() => {}} label="Your brain" />
        </Rise>
        <Line order={1} size={22} soft>Your</Line>
        <Line order={2} size={year ? 150 : Math.min(112, (wide / name.length) * 2.35)} display>{name}</Line>
        <Line order={3} size={19} soft>{year ? "A year of things you found, and how they came together." : "What you found, and how it came together."}</Line>
      </>
    ),
  });
  if (recap.topics > 0) {
    const change = recap.before === null ? null : recap.topics - recap.before;
    list.push({
      id: "topics",
      back: BLUE.back,
      body: (
        <>
          {recap.shown.length > 0 && <Gliding topics={recap.shown} screen={width} />}
          <Count order={1} size={140} to={recap.topics} />
          <Line order={2} size={26}>{recap.topics === 1 ? "new topic in your brain" : "new topics in your brain"}</Line>
          {change !== null && <Line order={3} size={17} soft>{change === 0 ? `As many as in ${previousName(recap.period)}.` : `${Math.abs(change)} ${change > 0 ? "more" : "fewer"} than in ${previousName(recap.period)}.`}</Line>}
        </>
      ),
    });
  }
  if (recap.notes > 0 || recap.connections > 0) {
    list.push({
      id: "made",
      back: VIOLET,
      behind: recap.photos.length === 0 ? <Breathing words="made" form="weave" width={width} height={height * 0.7} /> : undefined,
      body: (
        <>
          {recap.photos.length > 0 && <Prints ids={recap.photos.slice(-4)} width={wide} />}
          <View style={{ flexDirection: "row", gap: 30 }}>
            {recap.notes > 0 && (
              <View style={{ flex: 1 }}>
                <Count order={2} size={112} to={recap.notes} />
                <Line order={3} size={19}>{recap.notes === 1 ? "note written" : "notes written"}</Line>
              </View>
            )}
            {recap.connections > 0 && (
              <View style={{ flex: 1 }}>
                <Count order={4} size={112} to={recap.connections} />
                <Line order={5} size={19}>{recap.connections === 1 ? "connection made" : "connections made"}</Line>
              </View>
            )}
          </View>
        </>
      ),
    });
  }
  list.push({
    id: "when",
    back: BLUE.back,
    behind: <Breathing words="when" form="spiral" width={width} height={height * 0.36} />,
    body: (
      <>
        <View style={{ paddingBottom: 34 }}>
          <FilledIn down={!year} width={wide} height={recapDotsHeight(recap.period, recap.parts, wide)}>
            <RecapDots period={recap.period} parts={recap.parts} width={wide} color="#ffffff" />
          </FilledIn>
          {year && <Rise order={1} style={{ flexDirection: "row", paddingTop: 8 }}>{[..."JFMAMJJASOND"].map((letter, i) => <Txt key={i} size={12} style={{ flex: 1, textAlign: "center", color: "#d5dcf3" }}>{letter}</Txt>)}</Rise>}
        </View>
        <Line order={2} size={72} display>{plural(recap.days, "curious day")}</Line>
        {recap.run > 1 && <Line order={3} size={19} soft>{`Your longest streak was ${recap.run} days in a row.`}</Line>}
      </>
    ),
  });
  if (recap.tags.length > 0) {
    list.push({
      id: "tags",
      back: NIGHT.back,
      body: (
        <>
          <Line order={0} size={19} soft>You kept coming back to</Line>
          <View style={{ gap: 14, paddingTop: 18 }}>
            {recap.tags.map(({ tag, count, topic }, i) => (
              <Rise key={tag} order={i + 1} style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
                <View style={{ overflow: "hidden", borderRadius: 22 }}>
                  <Cover topic={{ ...topic, isMaster: true }} width={i === 0 ? 112 : 76} height={i === 0 ? 112 : 76} gap={9} />
                </View>
                <View style={{ flex: 1 }}>
                  <Title size={i === 0 ? 60 : 40} numberOfLines={1} adjustsFontSizeToFit style={{ color: "#ffffff" }}>{tag}</Title>
                  <Txt size={14} numberOfLines={1} style={{ color: "#d5dcf3" }}>{count === 1 ? topic.title : `${topic.title} and ${count - 1} more`}</Txt>
                </View>
              </Rise>
            ))}
          </View>
        </>
      ),
    });
  }
  const { star } = recap;
  if (star) {
    const grown = [star.notes > 0 && plural(star.notes, "note"), star.links > 0 && plural(star.links, "connection")].filter(Boolean).join(" and ");
    list.push({
      id: "star",
      back: BLUE.back,
      behind: <SlowZoom topic={star} width={width} height={top} into={BLUE.back} />,
      body: (
        <>
          <Line order={0} size={19} soft>You went deepest into</Line>
          <Line order={1} size={star.title.length > 22 ? 54 : 78} display>{star.title}</Line>
          <Line order={2} size={19} soft>{`It got ${grown}.`}</Line>
          <Rise order={3} style={{ alignItems: "flex-start", paddingTop: 18 }}>
            <Button title="Open topic" look="white" onPress={() => router.push(`/concept/${star.id}`)} />
          </Rise>
        </>
      ),
    });
  }
  if (recap.likes > 0 || recap.followers > 0) {
    list.push({
      id: "others",
      back: VIOLET,
      behind: <Breathing words="others" form="ripple" width={width} height={height * 0.7} />,
      body: (
        <>
          <Line order={0} size={19} soft>And others noticed</Line>
          {recap.followers > 0 && <Line order={1} size={78} display>{plural(recap.followers, "new follower")}</Line>}
          {recap.likes > 0 && <Line order={2} size={78} display>{plural(recap.likes, "like")}</Line>}
        </>
      ),
    });
  }
  const last = list.length; // the card to share
  const backs = [...list.map(({ back }) => back), "#1b2230"];

  // The pages follow the finger, or `turn` when a button or a tap moves them on.
  const pages = useAnimatedRef<Animated.ScrollView>();
  const offset = useSharedValue(0); // in pages
  const turn = useSharedValue(-1);
  const show = (index: number) => {
    setAt(index);
    setReached((old) => Math.max(old, index));
  };
  const onScroll = useAnimatedScrollHandler({
    onBeginDrag: () => {
      cancelAnimation(turn);
      turn.value = -1;
    },
    onScroll: (event) => {
      offset.value = event.contentOffset.x / width;
    },
  });
  useAnimatedReaction(
    () => turn.value,
    (to) => {
      if (to >= 0) scrollTo(pages, to * width, 0, false);
    },
  );
  useAnimatedReaction(
    () => Math.round(offset.value),
    (now, before) => {
      if (before !== null && now !== before && turn.value < 0) scheduleOnRN(show, now);
    },
  );
  const go = (index: number) => {
    tap();
    show(index);
    turn.value = offset.value;
    turn.value = withTiming(index, TURN, (finished) => {
      if (finished) turn.value = -1;
    });
  };
  const back = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(offset.value, backs.map((_, i) => i), backs) }));
  const nextButton = useAnimatedStyle(() => ({ opacity: interpolate(offset.value, [last - 1, last - 0.5], [1, 0], "clamp") }));

  return (
    <Animated.View style={[{ flex: 1 }, back]}>
      <StatusBar style="light" />
      <Animated.ScrollView ref={pages} removeClippedSubviews={false} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16}>
        {/* Without `collapsable` the brain would be made anew, and blink, when its page stops being the one in front. */}
        {list.map(({ id, behind, body }, i) => (
          <View key={id} collapsable={false} accessibilityElementsHidden={i !== at} importantForAccessibility={i === at ? "auto" : "no-hide-descendants"} style={{ width, height: "100%" }}>
            {i <= reached + 1 && (
              <Opened value={i <= reached}>
                <Page index={i} offset={offset} width={width} behind={behind}>
                  <Pressable accessible={false} onPress={({ nativeEvent }) => (nativeEvent.pageX < width * 0.28 ? i > 0 && go(i - 1) : go(i + 1))} style={{ flex: 1, justifyContent: "flex-end", paddingTop: insets.top + 60, paddingHorizontal: 28, paddingBottom: insets.bottom + 112 }}>
                    {body}
                  </Pressable>
                </Page>
              </Opened>
            )}
          </View>
        ))}
        <View collapsable={false} accessibilityElementsHidden={at !== last} importantForAccessibility={at === last ? "auto" : "no-hide-descendants"} style={{ width, height: "100%" }}>
          {reached >= last - 1 && (
            <Page index={last} offset={offset} width={width}>
              <View style={{ flex: 1, justifyContent: "center", gap: 22, paddingTop: insets.top + 56, paddingHorizontal: 28, paddingBottom: insets.bottom + 20 }}>
                <CardPreview card={card} height={SHAPES.story} scale={scale} label={`A card with your ${periodName(recap.period)} recap`}>
                  <RecapCard recap={recap} author={{ name: me.name, handle: me.handle ?? "", avatar: me.avatar }} look={look} />
                </CardPreview>
                <CardTools looks={looks} look={look} onLook={setLook} />
                {share.error && <Txt style={{ textAlign: "center", color: "#ffffff" }}>{share.error}</Txt>}
                <Button title="Share picture" busy={share.busy} onPress={() => share.run(() => sharePicture(card, CARD_WIDTH, SHAPES.story).then(done))} look="white" />
              </View>
            </Page>
          )}
        </View>
      </Animated.ScrollView>

      <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, height: insets.top + 80, experimental_backgroundImage: "linear-gradient(to bottom, #00000073, #00000000)" }} />
      <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, top: insets.top + 6, flexDirection: "row", alignItems: "center", paddingLeft: 28, paddingRight: 12 }}>
        <View accessible accessibilityLabel={`Page ${at + 1} of ${last + 1}`} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 7 }}>
          {backs.map((_, i) => <Marker key={i} index={i} offset={offset} />)}
        </View>
        <IconButton label="Close" onPress={close}>
          <X color="#ffffff" size={24} />
        </IconButton>
      </View>
      <Animated.View pointerEvents={at < last ? "box-none" : "none"} accessibilityElementsHidden={at === last} importantForAccessibility={at === last ? "no-hide-descendants" : "auto"} style={[{ position: "absolute", left: 28, right: 28, bottom: insets.bottom + 24 }, nextButton]}>
        <Button title="Next" look="glass" onPress={() => at < last && go(at + 1)} />
      </Animated.View>
    </Animated.View>
  );
}

/** One of the marks at the top, which stretches while its page is in front. */
function Marker({ index, offset }: { index: number; offset: SharedValue<number> }) {
  const shape = useAnimatedStyle(() => ({ width: interpolate(Math.abs(offset.value - index), [0, 1], [24, 7], "clamp"), opacity: interpolate(offset.value - index, [-1, 0], [0.4, 1], "clamp") }));
  return <Animated.View style={[{ height: 7, borderRadius: 4, backgroundColor: "#ffffff" }, shape]} />;
}
