const MAX_TAGS = 12;
const MAX_LENGTH = 30;

/** Tidies tags: no # or commas, no spare spaces, and each one once, whatever its capitals. `known` keeps the way a tag was first written. */
export function cleanTags(tags: string[], known: string[] = []) {
  const spelling = new Map(known.map((tag) => [tag.toLowerCase(), tag]));
  const kept = new Map<string, string>();
  for (const raw of tags) {
    const tag = raw.replace(/[#,]/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_LENGTH).trim();
    if (tag && !kept.has(tag.toLowerCase())) kept.set(tag.toLowerCase(), spelling.get(tag.toLowerCase()) ?? tag);
  }
  return [...kept.values()].slice(0, MAX_TAGS);
}

/** Whether a topic matches what was typed, by its name or its tags. "#space" only looks at tags. */
export function findable(topic: { title: string; tags: string[] }, query: string) {
  const q = query.trim().toLowerCase();
  const tag = q.replace(/^#/, "");
  return (!q.startsWith("#") && topic.title.toLowerCase().includes(q)) || (tag !== "" && topic.tags.some((other) => other.toLowerCase().includes(tag)));
}
