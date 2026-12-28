import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseLapPair } from "./ILooseLapPair";
import type { ILooseState } from "./ILooseState";
import type { ILooseWeave } from "./ILooseWeave";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { findCross } from "./findCross";
import { readFoot } from "./readFoot";
import { recallLap } from "./recallLap";
import { refitBoxTree } from "./refitBoxTree";
import { squared } from "./squared";

/**
 * Longest step in which something moves, seconds. A longer one only asks whether everything rests, and what
 * goes farther in it than in this time does not.
 */
const LONGEST: number = 1 / 60;

/**
 * List where cords can meet each other within a step.
 *
 * No piece goes farther in it than twice the greatest present speed of its ends, plus what the weight
 * gives. The speed that all points share brings nothing nearer to anything else, so it does not count.
 * Two pieces that can meet are listed with the points of each on the other one, and then by themselves. Of
 * those that only resist each other the pieces alone count.
 *
 * @param length Seconds of the step. With 0 only what is nearer than the tolerance is listed.
 */
export function listNearLaps(
  one: ILooseCase,
  weave: ILooseWeave,
  { places, speeds, laps }: Pick<ILooseState, "places" | "speeds" | "laps">,
  length: number,
): readonly ILooseLapPair[] {
  const { cords, owners, masses, radii, pieces, ties, distance, props: { gravity } } = one;
  const count: number = pieces.length / 2;
  if (weave.crosses.size === 0 || count < 2) return [];
  const { last, gone } = recallLap(laps, weave.chains, masses.length);
  const mean: readonly number[] = [0, 1, 2].map((axis) =>
    masses.reduce(
      (sum, _, point) => sum + speeds[3 * point + axis] / masses.length,
      0,
    ),
  );
  const fast: readonly number[] = Array.from(masses, (_, point) =>
    Math.sqrt(
      [0, 1, 2].reduce(
        (sum, axis) => sum + squared(speeds[3 * point + axis] - mean[axis]),
        0,
      ),
    ),
  );
  const time: number = Math.min(length, LONGEST);
  const falls: number = time * time * Math.sqrt(gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z) +
    distance / 2;
  const groups: readonly (readonly number[])[] = Array.from(
    { length: count },
    (_, piece) => [pieces[2 * piece], pieces[2 * piece + 1]],
  );
  const goes: readonly number[] = groups.map(
    ([a, b]) => 2 * time * Math.max(fast[a], fast[b]) + falls,
  );
  /** How much farther than the cord what lies on the ends of each piece keeps others away. */
  const loaded: readonly number[] = groups.map(
    ([a, b]) => Math.max(radii[a], radii[b]) - cords[owners[a]].radius,
  );
  const cache = weave.treeCache;
  let boxes: Float64Array;
  if (cache && cache.nearCount === count && cache.nearBoxes.length === 6 * count) {
    boxes = cache.nearBoxes;
  } else {
    boxes = new Float64Array(6 * count);
  }
  for (let piece: number = 0; piece < count; ++piece) {
    const a: number = pieces[2 * piece]!;
    const b: number = pieces[2 * piece + 1]!;
    const pad: number = cords[owners[a]!]!.radius + loaded[piece]! + goes[piece]!;
    const a3: number = 3 * a;
    const b3: number = 3 * b;
    const box: number = 6 * piece;
    boxes[box] = Math.min(places[a3]!, places[b3]!) - pad;
    boxes[box + 1] = Math.min(places[a3 + 1]!, places[b3 + 1]!) - pad;
    boxes[box + 2] = Math.min(places[a3 + 2]!, places[b3 + 2]!) - pad;
    boxes[box + 3] = Math.max(places[a3]!, places[b3]!) + pad;
    boxes[box + 4] = Math.max(places[a3 + 1]!, places[b3 + 1]!) + pad;
    boxes[box + 5] = Math.max(places[a3 + 2]!, places[b3 + 2]!) + pad;
  }
  let tree: IBoxTree;
  if (cache && cache.nearCount === count && cache.nearTree !== null) {
    tree = cache.nearTree;
    refitBoxTree(tree, boxes);
  } else {
    tree = buildBoxTree(boxes);
    if (cache) {
      cache.nearCount = count;
      cache.nearBoxes = boxes;
      cache.nearTree = tree;
    }
  }
  const fixed: ReadonlySet<number> = new Set(ties.map(({ point }) => point));

  const listed: Map<number, ILooseLapPair> = new Map();
  function add(a: number, b: number, cross: ILooseCross): void {
    if (!listed.has(a * count + b))
      listed.set(a * count + b, { a, b, cross, last: last(a, b), gone: gone(a, b) });
  }
  function meet(a: number, b: number, cross: ILooseCross): void {
    if ([...groups[a], ...groups[b]].every((point) => fixed.has(point))) return;
    if (cross.rule.kind !== "passes") {
      for (const point of groups[a]) add(point, b, cross);
      for (const point of groups[b]) add(point, a, cross);
    }
    add(masses.length + a, b, cross);
  }
  for (let a: number = 0; a < count; ++a)
    for (const b of findBoxes(tree, boxes, boxes, a, a + 1)) {
      const cross: ILooseCross | null = findCross(one, weave, a, b);
      if (
        cross &&
        readFoot(one, masses.length + a, b, places).length < cross.near + loaded[a] + loaded[b] + goes[a] + goes[b]
      )
        meet(a, b, cross);
    }
  // What is stuck holds however far it is drawn away.
  for (const { a, b, mark } of laps) {
    const own: number = a < masses.length
      ? weave.chains.around[a][0]
      : a - masses.length;
    const cross: ILooseCross | null = mark === 3
      ? findCross(one, weave, own, b)
      : null;
    if (cross?.rule.kind === "sticks") add(a, b, cross);
  }
  return [...listed.values()];
}
