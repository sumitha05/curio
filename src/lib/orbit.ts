// How everything on the Brain page turns together: topics have a place around the brain, and swing in front of and behind it.
// The website and the app keep the same copy of this file. "worklet" lets the app run these while it animates.

/** A place around the brain's middle: x to the right, y down, z towards you. */
export type Place = { x: number; y: number; z: number };
export type Pose = { turn: number; tilt: number };

export const REST_TILT = 0.12;
export const REST: Pose = { turn: 0, tilt: REST_TILT };
const EYE = 1500; // how far away it is seen from: closer makes the difference between near and far bigger

/** Where a place shows up once everything is turned. `depth` is above 0 when it is in front of the brain's middle. */
export function project(p: Place, { turn, tilt }: Pose) {
  "worklet";
  const back = p.z * Math.cos(turn) - p.x * Math.sin(turn);
  const depth = back * Math.cos(tilt) - p.y * Math.sin(tilt);
  const scale = EYE / Math.max(EYE / 3, EYE - depth);
  return { x: (p.x * Math.cos(turn) + p.z * Math.sin(turn)) * scale, y: (p.y * Math.cos(tilt) + back * Math.sin(tilt)) * scale, depth, scale };
}

/** Where something without connections has drifted to. It bobs as everything turns, so it rests when the brain does. */
export function adrift(p: Place, { turn }: Pose): Place {
  "worklet";
  return { x: p.x + Math.cos(turn * 3 + p.z) * 7, y: p.y + Math.sin(turn * 5 + p.x) * 9, z: p.z };
}

/** The turn that brings a place to the front. */
export const facing = (p: Place) => Math.atan2(-p.x, p.z);

/** A straight line between two places: its middle, length and angle, and the depth of the end that is furthest away. */
export function lineBetween(from: Place, to: Place, pose: Pose) {
  "worklet";
  const a = project(from, pose);
  const b = project(to, pose);
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, length: Math.hypot(b.x - a.x, b.y - a.y), angle: Math.atan2(b.y - a.y, b.x - a.x), depth: Math.min(a.depth, b.depth) };
}

/** Where a line from the brain leaves its surface. */
export function brainSurface(to: Place): Place {
  const part = 0.9 / (Math.hypot(to.x / 118, to.y / 96, to.z / 92) || 1);
  return { x: to.x * part, y: to.y * part, z: to.z * part };
}

// What covers what: lines behind, topics behind, the brain, lines in front, topics in front.
export const BRAIN_LAYER = 20;
export function lineLayer(depth: number) {
  "worklet";
  return depth < 0 ? 1 : BRAIN_LAYER + 1;
}
export function topicLayer(depth: number, reach: number) {
  "worklet";
  return (depth < 0 ? BRAIN_LAYER - 1 : BRAIN_LAYER + 10) + Math.round((depth / reach) * 8);
}

/** Things further away are fainter. */
export function clarity(depth: number, reach: number) {
  "worklet";
  return Math.min(1, Math.max(0.45, 0.8 + (depth / reach) * 0.45));
}

/** How far the topics reach from the middle, sideways and up, whichever way they are turned. */
export function reachOf(topics: (Place & { width: number; height: number })[], brain: { width: number; height: number }) {
  return {
    across: Math.max(brain.width / 2, ...topics.map((t) => Math.hypot(t.x, t.z) + t.width / 2)),
    up: Math.max(brain.height / 2, ...topics.map((t) => Math.abs(t.y) + Math.hypot(t.x, t.z) * Math.sin(REST_TILT) + t.height / 2)),
  };
}
