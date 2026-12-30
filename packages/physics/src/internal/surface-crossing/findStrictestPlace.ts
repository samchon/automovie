import {
  AutoMovieGeometryMath,
  type AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometrySurfaceTreeOperations,
} from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { lowerGapNorm } from "../surface-gap/lowerGapNorm";
import { upperFrameProduct } from "../surface-gap/upperFrameProduct";
import type { ICrossingDepth } from "./ICrossingDepth";
import type { ICrossingDirection } from "./ICrossingDirection";
import type { ICrossingPart } from "./ICrossingPart";
import { describeCrossingPlace } from "./describeCrossingPlace";
import { readCrossingLabel } from "./readCrossingLabel";

/**
 * State a measured point with the label of the holder that admits least of all those that a point
 * up to `shift` away may have.
 *
 * Such a point is nearest to a triangle no farther from here than the nearest one and twice the
 * shift, and its nearest place on any triangle moves no farther than it does. So a corner may
 * count most there when its weight can still pass the others by the shift.
 *
 * @param own The label of the mover.
 * @returns The place, or null when none of those labels is asked.
 */
export function findStrictestPlace(
  direction: ICrossingDirection,
  point: readonly [number, number, number],
  near: AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint,
  own: number | null,
  shift: number,
): ICrossingDepth | null {
  const { holder, law, swapped, budget }: ICrossingDirection = direction;
  let strictest: ICrossingDepth | null = null;
  /** Whether a stricter one may still come. */
  function ask(held: number | null): boolean {
    if (law.counts !== null && !(swapped ? law.counts(held, own) : law.counts(own, held)))
      return true;
    const place: ICrossingDepth = describeCrossingPlace(
      direction,
      near.distance,
      point,
      own,
      held,
    );
    if (strictest === null || place.allowed < strictest.allowed) strictest = place;
    return strictest.allowed > law.least;
  }
  if (
    !ask(readCrossingLabel(direction, near)) ||
    direction.heldLabels === null ||
    (law.even && law.counts === null)
  )
    return strictest;
  const labels: ArrayLike<number> = direction.heldLabels;
  const { indices, tree }: ICrossingPart = holder;
  AutoMovieGeometrySurfaceTreeOperations.visitSurfaceWithin(
    tree,
    point,
    upperSum(near.distance, 2 * shift),
    (place: number, weights: Readonly<Float64Array>): boolean => {
      if (--budget.left < 0) return false;
      const at: number = 3 * tree.order[place]!;
      const held = [0, 1, 2].map((i: number): number => labels[indices[at + i]!]!);
      if (held[0] === held[1] && held[1] === held[2]) return ask(held[0]!);
      const play: readonly number[] = measurePlay(tree.corner, 9 * place, shift);
      return held.every(
        (label: number, i: number): boolean =>
          weights.some(
            (weight: number, j: number): boolean =>
              j !== i && lowerSum(weight, -play[j]!) > upperSum(weights[i]!, play[i]!),
          ) || ask(label),
      );
    },
  );
  return strictest;
}

/** Upper change of each barycentric weight, even on a nearly flat face. */
function measurePlay(corner: Float64Array, at: number, way: number): readonly number[] {
  // A weight's gradient has length opposite edge / twice area. Bound each
  // normal component before taking a norm, without squaring large values.
  function product(i: number, j: number, sign: number): number {
    const u = sign * corner[at + 3 + i]!, a = sign * corner[at + i]!;
    const v = corner[at + 6 + j]!, b = corner[at + j]!;
    const lo = lowerSum(u, -a), hi = upperSum(u, -a);
    const low = lowerSum(v, -b), high = upperSum(v, -b);
    return Math.max(
      upperFrameProduct(lo, low), upperFrameProduct(lo, high),
      upperFrameProduct(hi, low), upperFrameProduct(hi, high),
    );
  }
  function magnitude(i: number, j: number): number {
    return Math.max(
      0,
      -upperSum(product(i, j, 1), product(j, i, -1)),
      -upperSum(product(i, j, -1), product(j, i, 1)),
    );
  }
  const area = lowerGapNorm(magnitude(1, 2), magnitude(2, 0), magnitude(0, 1));
  if (!(area > 0)) return [Infinity, Infinity, Infinity];
  function edge(from: number, to: number): number {
    const a = corner[at + from]!, b = corner[at + to]!;
    return upperSum(Math.max(a, b), -Math.min(a, b));
  }
  function play(from: number, to: number): number {
    if (way === 0) return 0;
    const length = upperHypot3(edge(from, to), edge(from + 1, to + 1), edge(from + 2, to + 2));
    const share = upperProduct(way, length) / area;
    return share < Number.MAX_VALUE ? AutoMovieGeometryMath.adjacentFloat64(share, true) : Infinity;
  }
  return [play(3, 6), play(6, 0), play(0, 3)];
}
