import { useRouter } from "expo-router";
import { Flag, SendHorizontal, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { api, ApiError, type Comment, messageFor } from "@/lib/api";
import { dayLabel, timeLabel } from "@/lib/dates";
import { useColor } from "@/lib/theme";
import { done } from "@/lib/touch";
import { useAction } from "@/lib/use-action";
import { Avatar, Name } from "./People";
import { IconButton } from "./Screen";
import { Button, Field, Heading, Notice, Txt } from "./ui";

/** What people said about a topic or a post, and a place to add to it. `path` is where it is on the server. */
export function Comments({ path, comments, onChanged, onReport }: { path: string; comments: Comment[]; onChanged: () => Promise<void>; onReport: (id: string) => void }) {
  const color = useColor();
  const router = useRouter();
  const [text, setText] = useState("");
  const { busy, error, run } = useAction();
  const needsProfile = error === messageFor(new ApiError("profile-needed", 403));

  async function send() {
    if (await run(() => api(`${path}/comments`, "POST", { body: text }))) {
      setText("");
      done();
      await onChanged();
    }
  }

  const remove = (comment: Comment) =>
    Alert.alert("Delete this comment?", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => run(() => api(`/comments/${comment.id}`, "DELETE").then(onChanged)) },
    ]);

  return (
    <View style={{ gap: 14 }}>
      <Heading>{comments.length === 0 ? "Comments" : comments.length === 1 ? "1 comment" : `${comments.length} comments`}</Heading>
      {comments.length === 0 && <Txt tone="muted">No comments yet. Say what you think, or ask something.</Txt>}
      {comments.map((comment) => {
        const at = dayLabel(comment.at);
        return (
          <View key={comment.id} style={{ flexDirection: "row", gap: 12 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Visit ${comment.by.name}`} disabled={!comment.by.isPublic} onPress={() => router.push(`/person/${comment.by.handle}`)}>
              <Avatar person={comment.by} size={36} />
            </Pressable>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Name person={comment.by} size={15} />
                <Txt size={12} tone="muted">{at === "Today" ? timeLabel(comment.at) : at}</Txt>
              </View>
              <Txt style={{ lineHeight: 22 }}>{comment.body}</Txt>
            </View>
            <View style={{ flexDirection: "row", marginTop: -10, marginRight: -10 }}>
              {!comment.mine && (
                <IconButton label={`Report comment by ${comment.by.name}`} onPress={() => onReport(comment.id)}>
                  <Flag color={color.muted} size={15} />
                </IconButton>
              )}
              {comment.canDelete && (
                <IconButton label={`Delete comment by ${comment.by.name}`} onPress={() => remove(comment)}>
                  <Trash2 color={color.muted} size={16} />
                </IconButton>
              )}
            </View>
          </View>
        );
      })}
      {error && <Notice alert>{error}</Notice>}
      {needsProfile && <Button look="tinted" title="Set up your profile" onPress={() => router.push("/edit-profile")} />}
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
        <Field multiline maxLength={1000} accessibilityLabel="Comment" placeholder="Write a comment" value={text} onChangeText={setText} style={{ flex: 1, minHeight: 50, maxHeight: 140 }} />
        <Pressable accessibilityRole="button" accessibilityLabel="Send comment" disabled={busy || !text.trim()} onPress={send} style={({ pressed }) => ({ width: 50, height: 50, alignItems: "center", justifyContent: "center", borderRadius: 25, backgroundColor: color.fill, opacity: pressed || busy || !text.trim() ? 0.5 : 1 })}>
          <SendHorizontal color={color.onFill} size={20} />
        </Pressable>
      </View>
    </View>
  );
}
