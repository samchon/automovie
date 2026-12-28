import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseLapPair } from "./ILooseLapPair";
import type { ILooseWeave } from "./ILooseWeave";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { findCross } from "./findCross";
import { meetPieces } from "./meetPieces";
import { readFoot } from "./readFoot";
import { refitBoxTree } from "./refitBoxTree";

/**
 * Find the earliest fractional time in `(0, 1)` where two cord pieces pass through each other in a step,
 * or `null` when none do.
 *
 * Two pieces that were not listed must not touch at all. Of others the middles must not come nearer than half of
 * the distance at which they touch, or than half of what they had at the begin when they lay deeper in each other.
 *
 * @param laps What was listed for the step.
 * @param before Places of all points at its begin.
 * @param after The same at its end.
 */
export function findLapCrossing(
  one: ILooseCase,
  weave: ILooseWeave,
  laps: readonly ILooseLapPair[],
  before: Float64Array,
  after: Float64Array,
): { readonly share: number; readonly near: number } | null {
  const { cords, owners, masses, pieces } = one;
  const count: number = pieces.length / 2;
  if (weave.crosses.size === 0 || count < 2) return null;
  const listed: Map<number, ILooseLapPair> = new Map();
  for (let i: number = 0; i < laps.length; ++i) {
    const pair: ILooseLapPair = laps[i]!;
    if (pair.a >= masses.length)
      listed.set((pair.a - masses.length) * count + pair.b, pair);
  }
  const cache = weave.treeCache;
  let boxes: Float64Array;
  if (cache && cache.crossCount === count && cache.crossBoxes.length === 6 * count) {
    boxes = cache.crossBoxes;
  } else {
    boxes = new Float64Array(6 * count);
  }
  for (let piece: number = 0; piece < count; ++piece) {
    const p0: number = pieces[2 * piece]!;
    const p1: number = pieces[2 * piece + 1]!;
    const r: number = cords[owners[p0]!]!.radius;
    const a3: number = 3 * p0;
    const b3: number = 3 * p1;
    const box: number = 6 * piece;
    boxes[box] =
      Math.min(before[a3]!, before[b3]!, after[a3]!, after[b3]!) - r;
    boxes[box + 1] =
      Math.min(before[a3 + 1]!, before[b3 + 1]!, after[a3 + 1]!, after[b3 + 1]!) - r;
    boxes[box + 2] =
      Math.min(before[a3 + 2]!, before[b3 + 2]!, after[a3 + 2]!, after[b3 + 2]!) - r;
    boxes[box + 3] =
      Math.max(before[a3]!, before[b3]!, after[a3]!, after[b3]!) + r;
    boxes[box + 4] =
      Math.max(before[a3 + 1]!, before[b3 + 1]!, after[a3 + 1]!, after[b3 + 1]!) + r;
    boxes[box + 5] =
      Math.max(before[a3 + 2]!, before[b3 + 2]!, after[a3 + 2]!, after[b3 + 2]!) + r;
  }
  let tree: IBoxTree;
  if (cache && cache.crossCount === count && cache.crossTree !== null) {
    tree = cache.crossTree;
    refitBoxTree(tree, boxes);
  } else {
    tree = buildBoxTree(boxes);
    if (cache) {
      cache.crossCount = count;
      cache.crossBoxes = boxes;
      cache.crossTree = tree;
    }
  }
  const segA: [number, number] = [0, 0];
  const segB: [number, number] = [0, 0];
  let earliest: { readonly share: number; readonly near: number } | null = null;
  for (let a: number = 0; a < count; ++a) {
    segA[0] = pieces[2 * a]!;
    segA[1] = pieces[2 * a + 1]!;
    for (const b of findBoxes(tree, boxes, boxes, a, a + 1)) {
      const cross: ILooseCross | null = findCross(one, weave, a, b);
      if (!cross || cross.rule.kind === "passes") continue;
      const pair: ILooseLapPair | undefined = listed.get(a * count + b);
      if (pair?.gone) continue;
      const least: number = pair
        ? Math.min(cross.near, readFoot(one, masses.length + a, b, before).length) / 2
        : cross.near;
      if (least <= 0) continue;
      segB[0] = pieces[2 * b]!;
      segB[1] = pieces[2 * b + 1]!;
      const share: number | null = meetPieces(
        before,
        after,
        segA,
        segB,
        least,
      );
      if (share !== null && (earliest === null || share < earliest.share))
        earliest = { share, near: cross.near };
    }
  }
  return earliest;
}
