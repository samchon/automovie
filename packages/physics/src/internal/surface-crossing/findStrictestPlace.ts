import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import { upperSum } from "../clearance/upperSum";
import type { ICrossingDepth } from "./ICrossingDepth";
import type { ICrossingDirection } from "./ICrossingDirection";
import { describeCrossingPlace } from "./describeCrossingPlace";
import { readCrossingLabel } from "./readCrossingLabel";
import { visitCrossingLabels } from "./visitCrossingLabels";

/**
 * State a measured point with the label of the holder that admits least of all those that a point
 * up to `shift` away may have.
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
      near,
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
  visitCrossingLabels(
    holder,
    direction.heldLabels,
    point,
    upperSum(near.distance, near.error),
    shift,
    ask,
    (): boolean => --budget.left >= 0,
  );
  return strictest;
}
