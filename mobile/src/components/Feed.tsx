import { Flag, Trash2 } from "lucide-react-native";
import { type ReactElement, useState } from "react";
import { ActivityIndicator, Alert, FlatList, RefreshControl, useWindowDimensions, View } from "react-native";
import { api, messageFor, type Post } from "@/lib/api";
import { useColor } from "@/lib/theme";
import { useAction } from "@/lib/use-action";
import { useFeed } from "@/lib/use-feed";
import { BottomSheet } from "./BottomSheet";
import { type Reported, ReportSheet, Row } from "./People";
import { PostCard } from "./PostCard";
import { Loading, Notice } from "./ui";

const EDGE = 14;

/** What can be done with a post: take your own back, or report someone else's. */
export function PostMenu({ post, onClose, onRemoved }: { post: Post | null; onClose: () => void; onRemoved: (id: string) => void }) {
  const color = useColor();
  const [reported, setReported] = useState<Reported | null>(null);
  const { error, run } = useAction();
  const remove = (id: string) =>
    Alert.alert("Take it out of Synapse?", "Others won’t see it there any more, and its likes and comments are deleted. Your note stays in your brain.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Take it out",
        style: "destructive",
        onPress: async () => {
          if (!(await run(() => api(`/posts/${id}`, "DELETE")))) return;
          onClose();
          onRemoved(id);
        },
      },
    ]);
  return (
    <>
      <BottomSheet open={post !== null} label="More" onClose={onClose}>
        <View>
          {error && <Notice alert>{error}</Notice>}
          {post?.mine && <Row icon={<Trash2 color={color.accent} size={21} />} title="Take it out of Synapse" hint="Your note stays in your brain." onPress={() => remove(post.id)} />}
          {post && !post.mine && (
            <Row icon={<Flag color={color.accent} size={21} />} title="Report" onPress={() => {
              onClose();
              setReported({ kind: "post", target: post.id });
            }} />
          )}
        </View>
      </BottomSheet>
      <ReportSheet about={reported} onClose={() => setReported(null)} />
    </>
  );
}

/** A list of posts that goes on as it is scrolled, and is pulled down to look for new ones. */
export function Feed({ query, header, empty, top = 0, bottom }: { query: string; header?: ReactElement; empty: ReactElement; top?: number; bottom: number }) {
  const color = useColor();
  const width = useWindowDimensions().width - 2 * EDGE;
  const feed = useFeed(query);
  const [menu, setMenu] = useState<Post | null>(null);
  return (
    <>
      <FlatList
        data={feed.posts}
        keyExtractor={(post) => post.id}
        contentContainerStyle={{ gap: 18, paddingHorizontal: EDGE, paddingTop: top, paddingBottom: bottom }}
        initialNumToRender={3}
        windowSize={7}
        onEndReached={feed.more}
        onEndReachedThreshold={1.2}
        refreshControl={<RefreshControl refreshing={feed.refreshing} onRefresh={feed.refresh} progressViewOffset={top} colors={[color.accent]} tintColor={color.accent} progressBackgroundColor={color.panel} />}
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            {header}
            {feed.loaded && feed.error ? <Notice alert>{messageFor(feed.error)}</Notice> : null}
          </View>
        }
        ListEmptyComponent={feed.loaded ? empty : <Loading error={feed.error} retry={feed.reload} />}
        ListFooterComponent={feed.hasMore ? <ActivityIndicator color={color.accent} style={{ padding: 20 }} /> : undefined}
        renderItem={({ item }) => <PostCard post={item} width={width} onChange={(change) => feed.change(item.id, change)} onMore={() => setMenu(item)} />}
      />
      <PostMenu post={menu} onClose={() => setMenu(null)} onRemoved={(id) => feed.change(id, null)} />
    </>
  );
}
