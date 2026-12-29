import {
  type AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometrySurfaceTreeOperations,
} from "@automovie/geometry";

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
    near.distance + 2 * shift,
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
              j !== i && weight - play[j]! > weights[i]! + play[i]!,
          ) || ask(label),
      );
    },
  );
  return strictest;
}

/** How much the weight of each corner of a triangle may change along a way in its plane. */
function measurePlay(corner: Float64Array, at: number, way: number): readonly number[] {
  function side(from: number, to: number): readonly [number, number, number] {
    return [0, 1, 2].map(
      (axis: number): number => corner[at + 3 * to + axis]! - corner[at + 3 * from + axis]!,
    ) as [number, number, number];
  }
  const [ux, uy, uz] = side(0, 1);
  const [vx, vy, vz] = side(0, 2);
  const x: number = uy * vz - uz * vy;
  const y: number = uz * vx - ux * vz;
  const z: number = ux * vy - uy * vx;
  const area: number = Math.sqrt(x * x + y * y + z * z);
  return [0, 1, 2].map((i: number): number => {
    const [ex, ey, ez] = side((i + 1) % 3, (i + 2) % 3);
    return area === 0 ? Infinity : (way * Math.sqrt(ex * ex + ey * ey + ez * ez)) / area;
  });
}
