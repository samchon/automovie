import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseLapPair } from "./ILooseLapPair";
import type { ILooseMotion } from "./ILooseMotion";
import type { ILooseWeave } from "./ILooseWeave";
import { createPieceTree } from "./createPieceTree";
import { findBoxes } from "./findBoxes";
import { findCross } from "./findCross";
import { findCubicCrossing } from "./findCubicCrossing";
import { fitBoxTree } from "./fitBoxTree";
import { meetPieces } from "./meetPieces";
import { readFoot } from "./readFoot";

/**
 * Find the earliest possible crossing of two cord pieces. An unresolved interval also counts.
 *
 * Two pieces that were not listed must not touch at all. Of others the middles must not come nearer than half of
 * the distance at which they touch, or than half of what they had at the begin when they lay deeper in each other.
 *
 * @param laps What was listed for the step.
 * @param before Places of all points at its begin.
 * @param after The same at its end.
 * @param motion Endpoint rates and seconds for a cubic step. Without them both pieces move linearly.
 */
export function findLapCrossing(
  one: ILooseCase,
  weave: ILooseWeave,
  laps: readonly ILooseLapPair[],
  before: Float64Array,
  after: Float64Array,
  motion?: ILooseMotion,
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
  const cache: NonNullable<ILooseWeave["treeCache"]> = weave.treeCache ?? createPieceTree(count);
  const { boxes } = cache;
  const third: number = motion ? upperDiv(upperSum(motion.end, -motion.start), 3) : 0;
  for (let piece: number = 0; piece < count; ++piece) {
    const p0: number = pieces[2 * piece]!;
    const p1: number = pieces[2 * piece + 1]!;
    const r: number = cords[owners[p0]!]!.radius;
    const a3: number = 3 * p0;
    const b3: number = 3 * p1;
    const box: number = 6 * piece;
    // Rounded outward, so that no rounding leaves a pair out.
    for (let axis: number = 0; axis < 3; ++axis) {
      const [i, j]: [number, number] = [a3 + axis, b3 + axis];
      // Enclose the two interior Hermite controls as well as the chord.
      const pad: number = motion ? upperSum(r, upperProduct(third, Math.max(
        Math.abs(motion.initial[i]), Math.abs(motion.initial[j]),
        Math.abs(motion.final[i]), Math.abs(motion.final[j]),
      ))) : r;
      boxes[box + axis] = lowerSum(Math.min(before[i]!, before[j]!, after[i]!, after[j]!), -pad);
      boxes[box + axis + 3] = upperSum(Math.max(before[i]!, before[j]!, after[i]!, after[j]!), pad);
    }
  }
  const tree: IBoxTree = fitBoxTree(cache, boxes);
  const segA: [number, number] = [0, 0];
  const segB: [number, number] = [0, 0];
  let sample: Float64Array | undefined;
  let local: Pick<ILooseCase, "masses" | "pieces"> | undefined;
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
      const share: number | null = motion
        ? findCubicCrossing([...segA, ...segB], 2, before, after, motion, least, one.time,
          (places) => readFoot(one, masses.length + a, b, places).up, {
            travel: cross.near / 4,
            axis(t) {
              // Only these four points suggest an axis. The separation
              // proof uses their original world coordinates and rates.
              sample ??= new Float64Array(12);
              local ??= { masses, pieces: Uint32Array.of(0, 1, 2, 3) };
              const h = motion.end - motion.start;
              const u = 1 - t;
              for (let i = 0; i < 4; ++i) {
                const p = 3 * (i < 2 ? segA[i] : segB[i - 2]);
                for (let axis = 0; axis < 3; ++axis) {
                  const k = p + axis;
                  sample[3 * i + axis] = before[k] + t * t * (1 + 2 * u) * (after[k] - before[k])
                    + h * u * t * (u * motion.initial[k] - t * motion.final[k]);
                }
              }
              return readFoot(local, masses.length, 1, sample).up;
            },
          })
        : meetPieces(before, after, segA, segB, least);
      if (share !== null && (earliest === null || share < earliest.share))
        earliest = { share, near: cross.near };
    }
  }
  return earliest;
}
