/** Picks a Master topic at random, or any concept when there are none, but not the same one twice in a row. */
export function randomTopic(concepts: { id: string; isMaster: boolean }[], previous: string | null) {
  const masters = concepts.filter((c) => c.isMaster);
  const topics = masters.length > 0 ? masters : concepts;
  const others = topics.filter((c) => c.id !== previous);
  const from = others.length > 0 ? others : topics;
  return from[Math.floor(Math.random() * from.length)]?.id ?? null;
}
