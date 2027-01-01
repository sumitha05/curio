import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { Comments } from "@/components/Comments";
import { PostMenu } from "@/components/Feed";
import { type Reported, ReportSheet } from "@/components/People";
import { PostCard } from "@/components/PostCard";
import { StackScreen } from "@/components/Screen";
import { Button, Loading, Notice } from "@/components/ui";
import { type Comment, messageFor, type Post, useApi } from "@/lib/api";

/** One note in Synapse, with its comments. */
export default function PostPage() {
  const router = useRouter();
  const width = useWindowDimensions().width - 28;
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, reload } = useApi<{ post: Post; comments: Comment[] }>(`/posts/${id}`);
  const [changed, setChanged] = useState<{ of: Post; change: Partial<Post> } | null>(null); // until the next answer from the server
  const [menu, setMenu] = useState(false);
  const [reported, setReported] = useState<Reported | null>(null);
  const post = data && { ...data.post, ...(changed?.of === data.post ? changed.change : null) };
  const openId = post?.topic.openId;
  return (
    <>
      <StackScreen title="Synapse">
        {!data && <Loading error={error} retry={reload} />}
        {data && error ? <Notice alert>{messageFor(error)}</Notice> : null}
        {data && post && (
          <>
            <View style={{ marginHorizontal: -6 }}>
              <PostCard whole post={post} width={width} onChange={(change) => setChanged((old) => ({ of: data.post, change: { ...(old?.of === data.post ? old.change : null), ...change } }))} onMore={() => setMenu(true)} />
            </View>
            {openId && <Button look="tinted" title={post.mine ? "Open my topic" : `More on this from ${post.by.name}`} onPress={() => router.push(post.mine ? `/concept/${openId}` : `/shared/${openId}`)} />}
            <Comments path={`/posts/${id}`} comments={data.comments} onChanged={reload} onReport={(target) => setReported({ kind: "comment", target })} />
          </>
        )}
      </StackScreen>
      <PostMenu post={menu && post ? post : null} onClose={() => setMenu(false)} onRemoved={() => (router.canGoBack() ? router.back() : router.replace("/synapse"))} />
      <ReportSheet about={reported} onClose={() => setReported(null)} />
    </>
  );
}
