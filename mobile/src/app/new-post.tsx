import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { View } from "react-native";
import { DotArt } from "@/components/Dots";
import { Row } from "@/components/People";
import { StackScreen } from "@/components/Screen";
import { Button, Empty, Loading, Txt } from "@/components/ui";
import { imageSource, useApi } from "@/lib/api";
import { noteText } from "@/lib/note-text";
import { useColor } from "@/lib/theme";

type Mine = { id: string; conceptId: string; title: string; html: string; at: string; postId: string | null; image: string | null };

/** Chooses one of your notes to put in Synapse. */
export default function NewPost() {
  const color = useColor();
  const router = useRouter();
  const { data, error, reload } = useApi<Mine[]>("/notes");
  return (
    <StackScreen title="Post a note">
      {!data && <Loading error={error} retry={reload} />}
      {data?.length === 0 && (
        <View>
          <Empty>You haven’t written any notes yet. Open a topic and add one, then come back.</Empty>
          <Button look="primary" title="Open my topics" onPress={() => router.navigate("/concepts")} />
        </View>
      )}
      {data && data.length > 0 && <Txt tone="soft">Choose one to put in Synapse. You see how it looks before it’s posted.</Txt>}
      <View style={{ gap: 14 }}>
        {data?.map(({ id, conceptId, title, html, postId, image }) => (
          <Row
            key={id}
            icon={
              <View style={{ width: 58, height: 58, overflow: "hidden", borderRadius: 16, backgroundColor: color.tint }}>
                {image ? <Image source={imageSource(image)} style={{ width: 58, height: 58 }} contentFit="cover" /> : <DotArt words={title} width={58} height={58} gap={7} color={color.accent} />}
              </View>
            }
            title={title}
            hint={postId ? "In Synapse" : noteText(html).replace(/\n+/g, " ") || "A photo"}
            end={<ChevronRight color={color.muted} size={20} />}
            onPress={() => router.push(postId ? `/post/${postId}` : { pathname: "/note-card", params: { concept: conceptId, note: id, to: "synapse" } })}
          />
        ))}
      </View>
    </StackScreen>
  );
}
