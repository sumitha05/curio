import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { api, type Post } from "./api";

type Part = { posts: Post[]; next: string | null };

/** Synapse, loaded a part at a time. `query` says whose posts. It looks for new ones each time the screen comes back into view. */
export function useFeed(query: string) {
  const [state, setState] = useState<Part & { query: string; error?: unknown; loaded: boolean }>({ query, posts: [], next: null, loaded: false });
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);
  const loadingMore = useRef(false);
  const path = useCallback((after?: string | null) => `/feed?${[query, after && `after=${encodeURIComponent(after)}`].filter(Boolean).join("&")}`, [query]);

  const load = useCallback(async () => {
    const request = ++latest.current;
    try {
      const first = await api<Part>(path());
      if (request !== latest.current) return;
      setState((old) => {
        // The newest part is replaced, and older ones that were already loaded stay below it.
        const end = first.posts.at(-1)?.at;
        const older = old.query === query && first.next && end ? old.posts.filter((post) => post.at <= end && !first.posts.some(({ id }) => id === post.id)) : [];
        return { query, loaded: true, posts: [...first.posts, ...older], next: older.length > 0 ? old.next : first.next };
      });
    } catch (error) {
      if (request === latest.current) setState((old) => (old.query === query ? { ...old, error } : { query, posts: [], next: null, loaded: false, error }));
    }
  }, [path, query]);
  useFocusEffect(useCallback(() => void load(), [load]));

  const current = state.query === query;
  const next = current ? state.next : null;
  async function more() {
    if (!next || loadingMore.current) return;
    loadingMore.current = true;
    const request = latest.current;
    try {
      const part = await api<Part>(path(next));
      if (request === latest.current) setState((old) => ({ ...old, error: undefined, posts: [...old.posts, ...part.posts.filter((post) => !old.posts.some(({ id }) => id === post.id))], next: part.next }));
    } catch {
      // It tries again at the next scroll.
    } finally {
      loadingMore.current = false;
    }
  }

  return {
    posts: current ? state.posts : [],
    loaded: current && state.loaded,
    error: current ? state.error : undefined,
    hasMore: next !== null,
    more,
    reload: load,
    refreshing,
    refresh: async () => {
      setRefreshing(true);
      await load();
      setRefreshing(false);
    },
    change: (id: string, part: Partial<Post> | null) => setState((old) => ({ ...old, posts: part ? old.posts.map((post) => (post.id === id ? { ...post, ...part } : post)) : old.posts.filter((post) => post.id !== id) })),
  };
}
