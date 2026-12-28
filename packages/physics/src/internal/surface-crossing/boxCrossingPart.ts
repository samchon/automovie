import type { ICrossingSlot } from "./ICrossingSlot";

/**
 * Box a part at its present place from its box in its own frame, so that a part which no other
 * one comes near is never placed vertex by vertex.
 *
 * Each axis of the world takes the extent along each axis of the frame by the size of its share,
 * which holds the turned box. The error of the vertices widens it. The part has a triangle.
 *
 * @reference J. Arvo, "Transforming axis-aligned bounding boxes", Graphics Gems, 1990
 */
export function boxCrossingPart({ place, extent, box, error }: ICrossingSlot): void {
  for (let axis: number = 0; axis < 3; ++axis) {
    let low: number = place[9 + axis]!;
    let high: number = low;
    for (let from: number = 0; from < 3; ++from) {
      const share: number = place[3 * from + axis]!;
      const one: number = share * extent[from]!;
      const other: number = share * extent[from + 3]!;
      low += Math.min(one, other);
      high += Math.max(one, other);
    }
    box[axis] = low - error;
    box[axis + 3] = high + error;
  }
}
