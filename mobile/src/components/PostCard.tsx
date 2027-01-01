import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Ellipsis, Heart, MessageCircle, Rabbit, Share2 } from "lucide-react-native";
import { type ReactNode, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { api, imageSource, type Post } from "@/lib/api";
import { dayLabel } from "@/lib/dates";
import { useColor } from "@/lib/theme";
import { done, tap } from "@/lib/touch";
import { useAction } from "@/lib/use-action";
import { Cover, Fade } from "./Dots";
import { Avatar, Name } from "./People";
import { RichText } from "./RichText";
import { IconButton } from "./Screen";
import { Notice, Title, Txt } from "./ui";

/** How long ago, in short: "now", "5m", "3h", and the day when it is longer. */
function ago(iso: string) {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  return minutes < 1 ? "now" : minutes < 60 ? `${minutes}m` : minutes < 24 * 60 ? `${Math.floor(minutes / 60)}h` : dayLabel(iso);
}

const burst = { "0%": { opacity: 0, transform: [{ scale: 0.3 }] }, "25%": { opacity: 1, transform: [{ scale: 1.15 }] }, "45%": { opacity: 1, transform: [{ scale: 1 }] }, "100%": { opacity: 0, transform: [{ scale: 1.25 }] } } as const;

/** A note in Synapse. `width` is how wide it is. `whole` shows all of it, on its own page, and `preview` shows it before it is posted. */
export function PostCard({ post, width, whole, preview, onChange, onMore }: { post: Post; width: number; whole?: boolean; preview?: boolean; onChange?: (change: Partial<Post>) => void; onMore?: () => void }) {
  const color = useColor();
  const router = useRouter();
  const act = useAction();
  const open = () => {
    if (whole || preview) return;
    tap();
    router.push(`/post/${post.id}`);
  };

  // The heart answers at once, and goes back if the server says no.
  async function like(on: boolean) {
    if (preview || post.mine || on === post.liked || act.busy) return;
    const before = { liked: post.liked, likes: post.likes };
    onChange?.({ liked: on, likes: post.likes + (on ? 1 : -1) });
    if (!(await act.run(() => api(`/posts/${post.id}/like`, on ? "POST" : "DELETE", on ? {} : undefined)))) onChange?.(before);
  }
  const save = () =>
    act.run(async () => {
      await api(`/posts/${post.id}/save`, "POST", {});
      done();
      onChange?.({ saved: true });
    });

  const visitable = post.by.isPublic || post.mine;
  const title = (
    <Title size={post.topic.title.length > 24 ? 30 : 38} accessibilityRole="text" style={{ lineHeight: post.topic.title.length > 24 ? 33 : 41 }}>{post.topic.title}</Title>
  );
  return (
    <View style={{ width, overflow: "hidden", borderRadius: 28, backgroundColor: color.panel }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 16, paddingRight: 6, paddingVertical: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Visit ${post.by.name}`} disabled={!visitable || preview} onPress={() => {
          tap();
          router.push(`/person/${post.by.handle}`);
        }} style={({ pressed }) => ({ flex: 1, flexDirection: "row", alignItems: "center", gap: 12, opacity: pressed ? 0.6 : 1 })}>
          <Avatar person={post.by} size={42} />
          <View style={{ flex: 1 }}>
            <Name person={post.by} />
            <Txt size={13} tone="muted" numberOfLines={1}>{`@${post.by.handle}, ${ago(post.at)}`}</Txt>
          </View>
        </Pressable>
        {onMore && (
          <IconButton label={`More about ${post.by.name}’s note`} onPress={onMore}>
            <Ellipsis color={color.muted} size={21} />
          </IconButton>
        )}
      </View>

      {post.images.length > 0 ? (
        <>
          <Pictures ids={post.images} width={width} onLike={preview ? undefined : () => like(true)} />
          <Pressable accessible={false} onPress={open} style={{ paddingHorizontal: 18, paddingTop: 16 }}>{title}</Pressable>
        </>
      ) : (
        <Pressable accessible={false} onPress={open} style={{ minHeight: 168, justifyContent: "flex-end", paddingHorizontal: 18, paddingTop: 96 }}>
          <View style={{ position: "absolute", left: 0, top: 0 }}>
            <Cover topic={{ ...post.topic, image: null }} width={Math.round(width)} height={150} gap={11} />
            <Fade into={color.panel} from={15} />
          </View>
          {title}
        </Pressable>
      )}

      {post.html !== "" && (
        <Pressable accessibilityRole={whole || preview ? undefined : "button"} accessibilityLabel={whole || preview ? undefined : `Read ${post.by.name}’s note on ${post.topic.title}`} onPress={open} disabled={whole || preview} style={{ paddingHorizontal: 18, paddingTop: 8 }}>
          {whole ? <RichText html={post.html} /> : <Start height={post.images.length > 0 ? 120 : 210}><RichText short html={post.html} /></Start>}
        </Pressable>
      )}

      {preview ? (
        <View style={{ height: 20 }} />
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingTop: 8, paddingBottom: 10 }}>
          <Action label={post.liked ? "Unlike" : "Like"} on={post.liked} disabled={post.mine} count={post.likes} tone="personal" onPress={() => like(!post.liked)}>
            <Heart color={post.liked ? color.personal : color.soft} fill={post.liked ? color.personal : "transparent"} size={23} strokeWidth={1.9} />
          </Action>
          <Action label={whole ? "Comments" : "Read comments"} disabled={whole} count={post.comments} onPress={open}>
            <MessageCircle color={color.soft} size={23} strokeWidth={1.9} />
          </Action>
          <View style={{ flex: 1 }} />
          {!post.mine && (
            <IconButton label={post.saved ? "In your Rabbit Holes" : "Save topic to Rabbit Holes"} onPress={() => !post.saved && !act.busy && save()}>
              <Rabbit color={post.saved ? color.accent : color.soft} fill={post.saved ? `${color.accent}40` : "transparent"} size={23} strokeWidth={1.9} />
            </IconButton>
          )}
          <IconButton label="Share as a picture" onPress={() => router.push({ pathname: "/note-card", params: { post: post.id } })}>
            <Share2 color={color.soft} size={21} strokeWidth={1.9} />
          </IconButton>
        </View>
      )}
      {act.error && <View style={{ padding: 14, paddingTop: 0 }}><Notice alert>{act.error}</Notice></View>}
    </View>
  );
}

/** The start of something, which fades out when there is more of it. */
function Start({ height, children }: { height: number; children: ReactNode }) {
  const color = useColor();
  const [cut, setCut] = useState(false);
  return (
    <View pointerEvents="none" style={{ maxHeight: height, overflow: "hidden" }}>
      <View style={{ flexShrink: 0 }} onLayout={({ nativeEvent }) => setCut(nativeEvent.layout.height > height + 4)}>{children}</View>
      {cut && <Fade into={color.panel} from={55} />}
    </View>
  );
}

function Action({ label, on, disabled, count, tone, onPress, children }: { label: string; on?: boolean; disabled?: boolean; count: number; tone?: "personal"; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${count}`} accessibilityState={{ selected: on, disabled }} disabled={disabled} onPress={() => {
      tap();
      onPress();
    }} style={({ pressed }) => ({ minWidth: 48, height: 48, flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 12, opacity: pressed ? 0.5 : 1 })}>
      {children}
      {count > 0 && <Txt bold tone={on && tone ? tone : "soft"}>{String(count)}</Txt>}
    </Pressable>
  );
}

/** Photos to swipe through. Tapping one twice likes the post. */
function Pictures({ ids, width, onLike }: { ids: string[]; width: number; onLike?: () => void }) {
  const color = useColor();
  const still = useReducedMotion();
  const [at, setAt] = useState(0);
  const [hearts, setHearts] = useState(0);
  const last = useRef(0);
  const height = Math.round(width * (ids.length === 1 ? 0.86 : 1));
  const press = () => {
    if (!onLike) return;
    const now = Date.now();
    if (now - last.current < 320) {
      done();
      setHearts((count) => count + 1);
      onLike();
      last.current = 0;
    } else last.current = now;
  };
  return (
    <View>
      <ScrollView horizontal pagingEnabled nestedScrollEnabled scrollEnabled={ids.length > 1} showsHorizontalScrollIndicator={false} scrollEventThrottle={32} onScroll={({ nativeEvent }) => setAt(Math.round(nativeEvent.contentOffset.x / width))}>
        {ids.map((id, i) => (
          <Pressable key={id} accessible accessibilityRole="image" accessibilityLabel={`Photo ${i + 1} of ${ids.length}`} onPress={press}>
            <Image source={imageSource(id)} recyclingKey={id} style={{ width, height, backgroundColor: color.raised }} contentFit="cover" transition={180} />
          </Pressable>
        ))}
      </ScrollView>
      {ids.length > 1 && (
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 12, flexDirection: "row", justifyContent: "center", gap: 6 }}>
          {ids.map((id, i) => <View key={id} style={{ width: i === at ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: "#ffffff", opacity: i === at ? 1 : 0.55, boxShadow: "0 0 4px #00000066" }} />)}
        </View>
      )}
      {hearts > 0 && !still && (
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
          <Animated.View key={hearts} style={{ opacity: 0, animationName: burst, animationDuration: "850ms", animationTimingFunction: "ease-out" }}>
            <Heart color="#ffffff" fill="#ffffff" size={104} />
          </Animated.View>
        </View>
      )}
    </View>
  );
}
