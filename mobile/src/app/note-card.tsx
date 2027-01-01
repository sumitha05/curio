import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { useWindowDimensions, View, type ViewInstance } from "react-native";
import { CardTools } from "@/components/CardTools";
import { Choice } from "@/components/Choice";
import { PostCard } from "@/components/PostCard";
import { StackScreen } from "@/components/Screen";
import { CARD_WIDTH, CardPreview, cardStyles, NoteCard, type Shape, SHAPES } from "@/components/ShareCard";
import { Button, Loading, Notice, Txt } from "@/components/ui";
import { api, ApiError, type ConceptDetail, imageSource, type Me, type Person, type Post, type SharedTopic, useApi } from "@/lib/api";
import { SYNAPSE } from "@/lib/features";
import { noteText } from "@/lib/note-text";
import { sharePicture } from "@/lib/share";
import { done } from "@/lib/touch";
import { useAction } from "@/lib/use-action";

type Written = { topic: { title: string; dots: string | null }; html: string; images: string[]; by: Person };

/** Shares a note: your own in Synapse or as a picture. One from someone else, in their brain (`shared`) or in Synapse (`post`), only as a picture with their name on it. */
export default function ShareNote() {
  const { concept, note, shared, post, to } = useLocalSearchParams<{ concept?: string; note?: string; shared?: string; post?: string; to?: string }>();
  const { data, error, reload } = useApi<ConceptDetail | SharedTopic | { post: Post }>(post ? `/posts/${post}` : shared ? `/shared/${concept}` : `/concepts/${concept}`);
  const { data: me, error: meError, reload: reloadMe } = useApi<Me>("/me");
  const own = !shared && !post;
  const [way, setWay] = useState(SYNAPSE && to === "synapse" ? "synapse" : "picture");

  let written: Written | null = null;
  if (data && "post" in data) written = data.post;
  else if (data && me) {
    const entry = data.timeline.find((one) => one.id === note);
    const by = "person" in data ? data.person : { name: me.name, handle: me.handle ?? "", avatar: me.avatar, color: me.brainColor };
    if (entry) written = { topic: data.concept, html: entry.html, images: entry.images, by };
  }
  return (
    <StackScreen title="Share this note">
      {!written || !me ? (
        <Loading error={error ?? meError ?? (data && me ? new ApiError("not-found", 404) : undefined)} retry={() => {
          reload();
          reloadMe();
        }} />
      ) : (
        <>
          {SYNAPSE && own && <Choice bare label="How to share" value={way} onChange={setWay} options={[{ value: "picture", label: "As a picture" }, { value: "synapse", label: "In Synapse" }]} />}
          {own && way === "synapse" && data && "concept" in data ? <InSynapse written={written} concept={data.concept as ConceptDetail["concept"]} note={note!} me={me} /> : <AsPicture written={written} nameless={own && (!me.name || !me.handle)} />}
        </>
      )}
    </StackScreen>
  );
}

function InSynapse({ written, concept, note, me }: { written: Written; concept: ConceptDetail["concept"]; note: string; me: Me }) {
  const router = useRouter();
  const width = useWindowDimensions().width - 40;
  const { data: posted, error, reload } = useApi<{ id: string | null }>(`/posts?note=${note}`);
  const act = useAction();
  const nameless = !me.name || !me.handle;
  if (!posted) return <Loading error={error} retry={reload} />;
  if (posted.id) {
    return (
      <>
        <Notice>This note is in Synapse. When you change it, it changes there too.</Notice>
        <Button look="primary" title="See it in Synapse" onPress={() => router.push(`/post/${posted.id}`)} />
      </>
    );
  }
  const preview: Post = { id: "", at: new Date().toISOString(), topic: { title: concept.title, status: concept.status, isMaster: concept.isMaster, tags: concept.tags, dots: concept.dots, openId: null }, html: written.html, images: written.images, by: { ...written.by, isPublic: me.isPublic }, mine: true, likes: 0, liked: false, comments: 0, saved: false };
  return (
    <>
      <PostCard preview post={preview} width={width} />
      <Txt tone="soft" style={{ textAlign: "center" }}>{me.isPublic ? "Everyone on Curio can read it, like it and comment on it." : "Everyone on Curio can read this note. The rest of your brain stays private."}</Txt>
      {act.error && <Notice alert>{act.error}</Notice>}
      {concept.isPrivate ? (
        <Notice>This topic is “Only me”. Turn that off in the topic to post its notes.</Notice>
      ) : nameless ? (
        <Button look="primary" title="Add my name first" onPress={() => router.push("/edit-profile")} />
      ) : (
        <Button look="primary" title="Post to Synapse" busy={act.busy} onPress={async () => {
          if (!(await act.run(() => api("/posts", "POST", { note })))) return;
          done();
          router.dismissTo("/synapse");
        }} />
      )}
    </>
  );
}

function AsPicture({ written, nameless }: { written: Written; nameless: boolean }) {
  const router = useRouter();
  const screen = useWindowDimensions();
  const card = useRef<ViewInstance>(null);
  const [lookId, setLook] = useState("night");
  const [shape, setShape] = useState<Shape>("post");
  const [cut, setCut] = useState(false);
  const { busy, error, run } = useAction();
  const { topic, by } = written;
  const looks = cardStyles(by.color);
  const look = looks.find(({ id }) => id === lookId) ?? looks[0];
  const height = SHAPES[shape];
  const scale = Math.min((screen.width - 40) / CARD_WIDTH, (screen.height * 0.5) / height);
  return (
    <>
      <CardPreview card={card} height={height} scale={scale} label={`A card with this note on ${topic.title}${by.name ? `, by ${by.name}` : ""}`}>
        <NoteCard topic={topic} text={noteText(written.html)} photo={written.images[0] ? imageSource(written.images[0]) : null} author={by} look={look} shape={shape} onCut={setCut} />
      </CardPreview>
      <CardTools looks={looks} look={look} onLook={setLook} shape={shape} onShape={setShape} />
      {cut && <Txt size={13} tone="muted" style={{ textAlign: "center" }}>This note is long, so the card shows how it starts.</Txt>}
      {nameless && (
        <View style={{ gap: 10 }}>
          <Notice>Add your name and username, and they appear on your cards.</Notice>
          <Button look="tinted" title="Add my name" onPress={() => router.push("/edit-profile")} />
        </View>
      )}
      {error && <Notice alert>{error}</Notice>}
      <Button look="primary" title="Share picture" busy={busy} onPress={() => run(() => sharePicture(card, CARD_WIDTH, height).then(done))} />
    </>
  );
}
