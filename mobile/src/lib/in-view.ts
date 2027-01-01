// Which topics the brain shows when there are too many to read, and to move smoothly. The website and the app keep the same copy of this file.

import { facing, type Place, project, REST_TILT } from "./orbit";

const ALL = 56; // up to this many, all of them
const MOST = 48;
const MASTERS = 30;
const HOLES = 5;
const AROUND = 24; // of what a chosen topic is connected to

type Topic = { id: string; isMaster: boolean; exploreLater: boolean };
type Link = { source: string; target: string };

/** The topics that hold the brain together: the Master topics and the rest with the most connections, and a few Rabbit Holes. Null when all of them fit. */
export function mainTopics(concepts: Topic[], links: Link[]): Set<string> | null {
  if (concepts.length <= ALL) return null;
  const count = new Map<string, number>();
  for (const id of links.flatMap((link) => [link.source, link.target])) count.set(id, (count.get(id) ?? 0) + 1);
  const ranked = [...concepts].sort((a, b) => (count.get(b.id) ?? 0) - (count.get(a.id) ?? 0));
  const main = new Set([...ranked.filter((c) => c.isMaster && !c.exploreLater).slice(0, MASTERS), ...concepts.filter((c) => c.exploreLater).slice(0, HOLES)].map((c) => c.id));
  for (const { id, exploreLater } of ranked) {
    if (main.size >= MOST) break;
    if (!exploreLater) main.add(id);
  }
  return main;
}

/** The main topics, and a chosen one with what it is connected to. Others that would cover those, seen with the chosen one at the front, are left out. */
export function withChosen(main: Set<string> | null, chosen: string | null, topics: (Place & { id: string; width: number; height: number })[], links: Link[]) {
  const middle = main && topics.find((t) => t.id === chosen);
  if (!middle) return main;
  const around = links.flatMap((link) => (link.source === chosen ? [link.target] : link.target === chosen ? [link.source] : []));
  const near = new Set([middle.id, ...around.slice(0, AROUND)]);
  const pose = { turn: facing(middle), tilt: REST_TILT };
  const seen = (topic: (typeof topics)[number]) => {
    const { x, y, scale } = project(topic, pose);
    return { x, y, width: topic.width * scale, height: topic.height * scale };
  };
  const taken = topics.filter((t) => near.has(t.id)).map(seen);
  const free = topics.filter((t) => {
    if (!main.has(t.id) || near.has(t.id)) return false;
    const box = seen(t);
    return !taken.some((other) => Math.abs(other.x - box.x) < (other.width + box.width) / 2 && Math.abs(other.y - box.y) < (other.height + box.height) / 2);
  });
  return new Set([...near, ...free.map((t) => t.id)]);
}
