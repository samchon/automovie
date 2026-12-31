import { lowerSum } from "../clearance/lowerSum";
import { upperSum } from "../clearance/upperSum";
import type { ICrossingSlot } from "./ICrossingSlot";

/**
 * Box a part at its present place from its box in its own frame, so that a part which no other
 * one comes near is never placed vertex by vertex.
 *
 * Each axis of the world takes the extent along each axis of the frame by the size of its share,
 * which holds the turned box. The error of the vertices widens it. The part has a triangle. An
 * axis along which a place overflows has no end in either direction, so no pair is parted by it.
 *
 * @returns Whether the new box reaches beyond the previous one.
 *
 * @reference J. Arvo, "Transforming axis-aligned bounding boxes", Graphics Gems, 1990
 */
export function boxCrossingPart(
  slot: ICrossingSlot,
  extent: Float64Array = slot.extent,
  at: number = 0,
  box: Float64Array = slot.box,
): boolean {
  const { place, error } = slot;
  let expanded: boolean = false;
  for (let axis: number = 0; axis < 3; ++axis) {
    // Match poseCrossingPart's sum order so monotonicity encloses every
    // rounded coordinate, even when the local terms cancel the translation.
    let low: number = 0;
    let high: number = 0;
    const origin: number = place[9 + axis]!;
    let reach: number = Math.abs(origin);
    for (let from: number = 0; from < 3; ++from) {
      const share: number = place[3 * from + axis]!;
      const one: number = share * extent[at + from]!;
      const other: number = share * extent[at + from + 3]!;
      low += Math.min(one, other);
      high += Math.max(one, other);
      reach += Math.max(Math.abs(one), Math.abs(other));
    }
    // The sizes find an overflow before opposite infinities meet in a sum.
    const finite: boolean = reach < Infinity;
    const min: number = finite ? lowerSum(low + origin, -error) : -Infinity;
    const max: number = finite ? upperSum(high + origin, error) : Infinity;
    if (min < box[axis]! || max > box[axis + 3]!) expanded = true;
    box[axis] = min;
    box[axis + 3] = max;
  }
  return expanded;
}
