export type RevisionTopic = { id: string; title: string; dueAt: string };

/** One reminder a day at `hour`, for the topic that has waited longest by then. Topics that are never revised come round again. */
export function planReminders(topics: RevisionTopic[], hour: number, now = new Date(), days = 30) {
  const waiting = [...topics];
  const plan: { topic: RevisionTopic; at: Date }[] = [];
  const at = new Date(now);
  at.setHours(hour, 0, 0, 0);
  if (at <= now) at.setDate(at.getDate() + 1);
  for (let day = 0; day < days; day++) {
    const index = waiting.findIndex((topic) => Date.parse(topic.dueAt) <= at.getTime());
    if (index >= 0) {
      const [topic] = waiting.splice(index, 1);
      waiting.push(topic);
      plan.push({ topic, at: new Date(at) });
    }
    at.setDate(at.getDate() + 1);
  }
  return plan;
}
