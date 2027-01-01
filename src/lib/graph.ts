import { mainTopics } from "./in-view";
import { type Place, project, REST_TILT } from "./orbit";

// The Brain page's layout, shared by the website and the phone app: Master topics branch from the brain in every direction,
// and what they led to settles beyond them.
export const NODE_HEIGHT = 44;
export const BRAIN = { width: 270, height: 240 };
/** A Personal view and a Rabbit Hole have a small mark before their name. */
export const nodeWidth = ({ title, status, exploreLater }: { title: string; status: string; exploreLater: boolean }) => Math.max(72, 34 + title.length * 8) + (status === "personal" || exploreLater ? 20 : 0);

const EDGE_LENGTH = 170;
const GAP = 14; // smallest space between two concepts
const BRAIN_GAP = 34;
const VIEWS = 9; // it is kept tidy from this many angles

type Box = Place & { id: string; w: number };

/** A brain with each topic's place worked out, so the phone only has to draw it. The brain's middle is 0, 0, 0. */
export function placed<C extends Parameters<typeof layoutGraph>[0][number], R extends { source: string; target: string }>(graph: { concepts: C[]; relationships: R[] }, color: string | null) {
  const at = layoutGraph(graph.concepts, graph.relationships);
  return { brain: { ...BRAIN, color }, concepts: graph.concepts.map((c) => ({ ...c, ...at.get(c.id)!, width: nodeWidth(c), height: NODE_HEIGHT })), relationships: graph.relationships };
}

type Topics = { id: string; title: string; isMaster: boolean; status: string; exploreLater: boolean }[];
type Links = { source: string; target: string }[];

/** Each concept's place around the brain. The same graph always gives the same layout.
 * When there are too many to show at once, the main ones are placed around the brain and the rest around those, in rows that can be read once one is chosen. */
export function layoutGraph(concepts: Topics, relationships: Links) {
  const main = mainTopics(concepts, relationships);
  if (!main) return layoutAll(concepts, relationships);
  const at = layoutAll(concepts.filter((c) => main.has(c.id)), relationships);
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const linked = new Map<string, string[]>(concepts.map((c) => [c.id, []]));
  for (const { source, target } of relationships) {
    linked.get(source)?.push(target);
    linked.get(target)?.push(source);
  }
  const placed = [...at.keys()];
  const placeAround = (from: string) => {
    const middle = at.get(from)!;
    const far = Math.hypot(middle.x, middle.y, middle.z) || 1;
    const level = Math.hypot(middle.x, middle.z) || 1;
    // Sideways and up, as seen when this topic is at the front.
    const side = { x: middle.z / level, z: -middle.x / level };
    const up = { x: (-middle.x * middle.y) / (level * far), y: level / far, z: (-middle.z * middle.y) / (level * far) };
    let count = 0;
    for (const id of linked.get(from)!) {
      if (at.has(id) || !byId.has(id)) continue;
      const row = Math.floor(count / 4) + 1;
      const across = (count % 2 ? 1 : -1) * (nodeWidth(byId.get(id)!) / 2 + GAP) + (row % 2 ? 18 : -18);
      const down = (count % 4 < 2 ? 1 : -1) * row * (NODE_HEIGHT + GAP);
      at.set(id, { x: middle.x + side.x * across + up.x * down, y: middle.y + up.y * down, z: middle.z + side.z * across + up.z * down });
      placed.push(id);
      count++;
    }
  };
  for (let i = 0; i < placed.length; i++) placeAround(placed[i]);
  const alone = concepts.filter((c) => !at.has(c.id));
  for (const [i, { id }] of alone.entries()) {
    if (at.has(id)) continue;
    const way = spread(i, alone.length, 0.7);
    at.set(id, { x: way.x * 420, y: way.y * 420, z: way.z * 420 });
    for (let k = placed.push(id) - 1; k < placed.length; k++) placeAround(placed[k]);
  }
  return at;
}

function layoutAll(concepts: Topics, relationships: Links) {
  const linked = new Map<string, Set<string>>(concepts.map((c) => [c.id, new Set()]));
  for (const { source, target } of relationships) {
    if (source === target || !linked.has(source) || !linked.has(target)) continue;
    linked.get(source)!.add(target);
    linked.get(target)!.add(source);
  }
  const links = (id: string) => linked.get(id)!.size;
  const at = new Map<string, Box>();
  const anchors: { b: Box; radius: number; hold: number }[] = []; // how far each one is kept from the brain, and how firmly
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const put = (id: string, way: Place, radius: number, hold: number) => {
    const part = radius / (Math.hypot(way.x, way.y, way.z) || 1);
    const b = { id, x: way.x * part, y: way.y * part, z: way.z * part, w: nodeWidth(byId.get(id)!) };
    at.set(id, b);
    anchors.push({ b, radius, hold });
  };

  // Master topics start spread evenly around the brain, and what they led to starts beyond them.
  // Connected concepts without a Master topic do the same from their most connected one.
  const masters = concepts.filter((c) => c.isMaster && !c.exploreLater).map((c) => c.id);
  const others = concepts.filter((c) => !c.isMaster && links(c.id) > 0).map((c) => c.id);
  others.sort((a, b) => links(b) - links(a));
  const groups: string[][] = []; // each root, followed by what it leads to
  const seen = new Set<string>(masters);
  const collect = (roots: string[]) => {
    const found = roots.map((id) => [id]);
    for (let i = 0; found.some((group) => i < group.length); i++) {
      for (const group of found) {
        for (const id of group[i] ? linked.get(group[i])! : []) {
          if (seen.has(id)) continue;
          seen.add(id);
          group.push(id);
        }
      }
    }
    groups.push(...found);
  };
  collect(masters);
  for (const id of others) {
    if (seen.has(id)) continue;
    seen.add(id);
    collect([id]);
  }
  const ring = Math.max(265, Math.sqrt(groups.length) * 95); // how far Master topics are from the brain
  groups.forEach(([root, ...rest], i) => {
    const out = spread(i, groups.length, 0);
    put(root, out, ring, 0.5);
    rest.forEach((id, k) => {
      const aside = spread(k, rest.length, i);
      const room = Math.sqrt(k + 1) * 0.12 + 0.35;
      put(id, { x: out.x + aside.x * room, y: out.y + aside.y * room, z: out.z + aside.z * room }, ring + 100 + Math.sqrt(k) * 28, 0.2);
    });
  });
  // Concepts without connections float in between.
  const loose = concepts.filter((c) => !at.has(c.id) && !c.exploreLater).map((c) => c.id);
  const shell = Math.max(ring * 0.9, Math.sqrt(loose.length) * 58);
  loose.forEach((id, i) => put(id, spread(i, loose.length, 1.2), shell + (i % 3) * 45, 0.3));
  // Rabbit Holes float closest to the brain.
  const holes = concepts.filter((c) => c.exploreLater).map((c) => c.id);
  holes.forEach((id, i) => put(id, spread(i, holes.length, 2.1), Math.max(215, Math.sqrt(holes.length) * 58), 0.3));

  const boxes = [...at.values()];
  const edges = [...linked].flatMap(([id, ends]) => [...ends].filter((end) => id < end).map((end) => ({ a: at.get(id)!, b: at.get(end)!, share: 1 / Math.min(links(id), links(end)) })));
  const steps = boxes.length > 400 ? 120 : 300;
  for (let step = 0; step < steps; step++) {
    const heat = 1 - step / steps;
    for (const { a, b, share } of edges) {
      const pull = (1 - EDGE_LENGTH / (distance(a, b) || 1)) * 0.25 * share * heat;
      draw(a, b, pull);
    }
    for (const { b, radius, hold } of anchors) {
      const pull = (1 - radius / (Math.hypot(b.x, b.y, b.z) || 1)) * hold;
      b.x -= b.x * pull;
      b.y -= b.y * pull;
      b.z -= b.z * pull;
    }
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const apart = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 + (b.z - a.z) ** 2;
        draw(a, b, -Math.min(0.1, (300 * heat) / (apart + 1)));
      }
    }
    separate(boxes, (step % VIEWS) * ((Math.PI * 2) / VIEWS), 0.6);
  }
  // It is first seen from the front, so nothing may overlap there.
  for (let i = 0; i < 400 && separate(boxes, 0, 1); i++);
  return new Map<string, Place>(boxes.map(({ id, x, y, z }) => [id, { x, y, z }]));
}

const distance = (a: Place, b: Place) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

/** Moves two places towards each other by a part of the distance between them, or apart when it is negative. */
function draw(a: Place, b: Place, part: number) {
  const x = (b.x - a.x) * part;
  const y = (b.y - a.y) * part;
  const z = (b.z - a.z) * part;
  a.x += x;
  a.y += y;
  a.z += z;
  b.x -= x;
  b.y -= y;
  b.z -= z;
}

/** One of `count` directions spread evenly around a ball. */
function spread(index: number, count: number, start: number): Place {
  const y = (((index + 0.5) / count) * 2 - 1) * 0.9;
  const angle = start + index * 2.4; // the golden angle
  const across = Math.sqrt(1 - y * y);
  return { x: Math.cos(angle) * across, y, z: Math.sin(angle) * across };
}

/** Moves concepts apart that overlap when seen from an angle, and from the front also off the brain. `firmly` is from 0 to 1.
 * Returns whether anything moved. */
function separate(boxes: Box[], angle: number, firmly: number) {
  const pose = { turn: angle, tilt: REST_TILT };
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const seen = boxes.map((b) => project(b, pose));
  const slide = (i: number, across: number, down: number) => {
    const b = boxes[i];
    b.x += (across * cos) / seen[i].scale;
    b.z += (across * sin) / seen[i].scale;
    b.y += down / seen[i].scale;
    seen[i] = project(b, pose);
  };
  let moved = false;
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const down = seen[j].y - seen[i].y;
      const y = (NODE_HEIGHT * (seen[i].scale + seen[j].scale)) / 2 + GAP - Math.abs(down);
      if (y <= 0.5) continue;
      const across = seen[j].x - seen[i].x;
      const x = (boxes[i].w * seen[i].scale + boxes[j].w * seen[j].scale) / 2 + GAP - Math.abs(across);
      if (x <= 0.5) continue;
      moved = true;
      const by = (Math.min(x, y) / 2) * firmly;
      const [dx, dy] = x < y ? [across < 0 ? -by : by, 0] : [0, down < 0 ? -by : by];
      slide(i, -dx, -dy);
      slide(j, dx, dy);
    }
    if (angle !== 0) continue;
    const at = seen[i];
    const x = (boxes[i].w * at.scale + BRAIN.width) / 2 + BRAIN_GAP - Math.abs(at.x);
    const y = (NODE_HEIGHT * at.scale + BRAIN.height) / 2 + BRAIN_GAP - Math.abs(at.y);
    if (x <= 0.5 || y <= 0.5) continue;
    moved = true;
    if (x < y) slide(i, at.x < 0 ? -x : x, 0);
    else slide(i, 0, at.y < 0 ? -y : y);
  }
  return moved;
}

/** Picks a Master topic at random, or any concept when there are none, but not the same one twice in a row. */
export function randomTopic(concepts: { id: string; isMaster: boolean }[], previous: string | null) {
  const masters = concepts.filter((c) => c.isMaster);
  const topics = masters.length > 0 ? masters : concepts;
  const others = topics.filter((c) => c.id !== previous);
  const from = others.length > 0 ? others : topics;
  return from[Math.floor(Math.random() * from.length)]?.id ?? null;
}
