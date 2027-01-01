import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Flag, Heart, Link as LinkIcon, Rabbit, Share2 } from "lucide-react-native";
import { useState } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";
import { Badges } from "@/components/Badges";
import { Comments } from "@/components/Comments";
import { Cover } from "@/components/Dots";
import { Avatar, Name, type Reported, ReportSheet } from "@/components/People";
import { HeroScreen, IconButton } from "@/components/Screen";
import { Timeline } from "@/components/Timeline";
import { Heading, Loading, Notice, Title, Txt } from "@/components/ui";
import { api, type ConceptStatus, messageFor, type SharedTopic, useApi } from "@/lib/api";
import { siteOf } from "@/lib/link";
import { HERO } from "@/lib/open-topic";
import { shareLink } from "@/lib/share";
import { useColor } from "@/lib/theme";
import { done, tap } from "@/lib/touch";
import { useAction } from "@/lib/use-action";

/** A topic in someone else's brain: to read, like, comment on and save. For its owner, it shows how others see it. */
export default function Shared() {
  const color = useColor();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { id, ...known } = useLocalSearchParams<{ id: string; title?: string; image?: string; dots?: string; status?: ConceptStatus; master?: string }>();
  const { data, error, reload } = useApi<SharedTopic>(`/shared/${id}`);
  const [liking, setLiking] = useState<boolean | null>(null); // what was just chosen, until the server agrees
  const [justSaved, setJustSaved] = useState<"new" | "existed" | null>(null);
  const [reported, setReported] = useState<Reported | null>(null);
  const act = useAction();

  if (!data) {
    return (
      <HeroScreen
        title={known.title ?? ""}
        picture={known.title ? <Cover topic={{ title: known.title, image: known.image, dots: known.dots, status: known.status ?? "unverified", isMaster: known.master === "1" }} width={Math.round(width)} height={HERO} gap={12} atOnce /> : null}
        heading={known.title ? <Title size={44} style={{ lineHeight: 48 }}>{known.title}</Title> : null}
      >
        <Loading error={error} retry={reload} />
      </HeroScreen>
    );
  }
  const { concept, person, mine, timeline, connections, sources, comments } = data;
  const liked = liking ?? data.liked;
  const likes = data.likes + (liked === data.liked ? 0 : liked ? 1 : -1);
  const saved = data.savedId !== null || justSaved !== null;

  async function like() {
    if (act.busy) return;
    tap();
    setLiking(!liked);
    await act.run(async () => {
      await api(`/shared/${id}/like`, liked ? "DELETE" : "POST", liked ? undefined : {});
      await reload();
    });
    setLiking(null);
  }

  const save = () =>
    act.run(async () => {
      const { existed } = await api<{ existed: boolean }>(`/shared/${id}/save`, "POST", {});
      setJustSaved(existed ? "existed" : "new");
      done();
    });

  return (
    <>
      <HeroScreen
        title={concept.title}
        picture={<Cover topic={concept} width={Math.round(width)} height={HERO} gap={12} atOnce />}
        action={
          <View style={{ flexDirection: "row", borderRadius: 24, backgroundColor: `${color.bg}a6` }}>
            <IconButton label="Share this topic" onPress={() => shareLink(`${concept.title}, from ${person.name}’s brain on Curio`, `/u/${person.handle}/${id}`)}>
              <Share2 color={color.accent} size={20} />
            </IconButton>
            {!mine && (
              <IconButton label="Report this topic" onPress={() => setReported({ kind: "topic", target: id })}>
                <Flag color={color.accent} size={20} />
              </IconButton>
            )}
          </View>
        }
        heading={<Title size={44} style={{ lineHeight: 48 }}>{concept.title}</Title>}
      >
        {error ? <Notice alert>{messageFor(error)}</Notice> : null}
        {act.error && <Notice alert>{act.error}</Notice>}
        <View style={{ gap: 16 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Visit ${person.name}`} onPress={() => router.push(`/person/${person.handle}`)} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, opacity: pressed ? 0.6 : 1 })}>
            <Avatar person={person} size={40} />
            <View style={{ flex: 1 }}>
              <Name person={person} />
              <Txt size={13} tone="muted">{`@${person.handle}`}</Txt>
            </View>
          </Pressable>
          {concept.shortDescription !== "" && <Txt size={18} style={{ lineHeight: 28 }}>{concept.shortDescription}</Txt>}
          <Badges isMaster={concept.isMaster} status={concept.status} tags={concept.tags} />
        </View>

        {mine ? (
          <Notice>{`This is how others see it. ${likes === 1 ? "1 person likes" : `${likes} people like`} it.`}</Notice>
        ) : (
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={liked ? "Unlike" : "Like"} accessibilityState={{ selected: liked }} onPress={like} style={({ pressed }) => ({ minHeight: 50, flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 25, paddingHorizontal: 20, backgroundColor: liked ? color.personalTint : color.raised, opacity: pressed ? 0.7 : 1 })}>
                <Heart color={liked ? color.personal : color.ink} fill={liked ? color.personal : "transparent"} size={20} />
                <Txt bold tone={liked ? "personal" : "ink"}>{String(likes)}</Txt>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={saved ? "In your Rabbit Holes" : "Save to Rabbit Holes"} disabled={saved || act.busy} onPress={save} style={({ pressed }) => ({ flex: 1, minHeight: 50, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 25, backgroundColor: saved ? color.tint : color.fill, opacity: pressed ? 0.7 : 1 })}>
                <Rabbit color={saved ? color.accent : color.onFill} size={20} />
                <Txt bold tone={saved ? "accent" : "onFill"}>{saved ? "Saved for later" : "Save to Rabbit Holes"}</Txt>
              </Pressable>
            </View>
            {justSaved && <Txt size={13} tone="muted" accessibilityLiveRegion="polite">{justSaved === "new" ? `It’s in your Rabbit Holes, on Curios and around your brain. ${person.name} can see that you saved it.` : "You already have a topic by this name."}</Txt>}
          </View>
        )}

        {timeline.length > 0 && (
          <View style={{ gap: 10 }}>
            <Heading>Notes</Heading>
            <Timeline sharedId={id} entries={timeline} />
          </View>
        )}

        {connections.length > 0 && (
          <View style={{ gap: 4 }}>
            <Heading>Connections</Heading>
            {connections.map((one) => (
              <Pressable key={one.id} accessibilityRole="button" onPress={() => router.push(`/shared/${one.otherId}`)} style={({ pressed }) => ({ minHeight: 56, justifyContent: "center", borderLeftWidth: 2, borderLeftColor: color.accent, paddingLeft: 16, opacity: pressed ? 0.6 : 1 })}>
                <Txt size={13} tone="muted">{one.outgoing ? `${one.type} →` : `← ${one.type}`}</Txt>
                <Txt bold size={16}>{one.otherTitle}</Txt>
                {one.explanation !== "" && <Txt size={14} tone="muted">{one.explanation}</Txt>}
              </Pressable>
            ))}
          </View>
        )}

        {sources.length > 0 && (
          <View>
            <Heading>Sources</Heading>
            {sources.map(({ id: sourceId, title, url }) => (
              <Pressable key={sourceId} accessibilityRole="link" disabled={!url} onPress={() => url && WebBrowser.openBrowserAsync(url)} style={({ pressed }) => ({ minHeight: 52, flexDirection: "row", alignItems: "center", gap: 14, opacity: pressed ? 0.6 : 1 })}>
                <LinkIcon color={color.accent} size={18} />
                <Txt numberOfLines={2} style={{ flex: 1 }}>{url ? siteOf(url) : title}</Txt>
              </Pressable>
            ))}
          </View>
        )}

        <Comments path={`/shared/${id}`} comments={comments} onChanged={reload} onReport={(target) => setReported({ kind: "comment", target })} />
      </HeroScreen>
      <ReportSheet about={reported} onClose={() => setReported(null)} />
    </>
  );
}
