import { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";

import type { ILooseWorkspace } from "./ILooseWorkspace";

/**
 * Divide a range of box numbers at its middle along the side on which the middles of the boxes spread
 * most. The first half then holds the lower middles. A tie goes by the number of the box.
 *
 * A box without an end, such as that of a ground, counts as if its middle were 0.
 *
 * @param order Numbers of boxes. The range from `from` up to `to` is reordered.
 * @returns Where the second half begins.
 */
export function splitBoxRange(
  order: Int32Array,
  boxes: Float64Array,
  from: number,
  to: number,
  storage?: ILooseWorkspace,
): number {
  function middleOf(box: number, axis: number): number {
    const low = boxes[6 * box + axis]!;
    const high = boxes[6 * box + 3 + axis]!;
    if (low > high || low === -Infinity || high === Infinity) return 0;
    // Halve before addition when like signs could overflow.
    return low < 0 && high > 0 ? (low + high) / 2 : low + (high - low) / 2;
  }
  let [longest, widest]: [number, number] = [0, -1];
  for (let axis: number = 0; axis < 3; ++axis) {
    let [least, most]: [number, number] = [Infinity, -Infinity];
    for (let place: number = from; place < to; ++place) {
      const middle: number = middleOf(order[place]!, axis);
      least = Math.min(least, middle);
      most = Math.max(most, middle);
    }
    if (most - least > widest) [longest, widest] = [axis, most - least];
  }
  const half: number = Math.floor((from + to) / 2);
  AutoMovieGeometrySpatialSearchOperations.partitionMeshOrdinals(order, half, from, to - 1, (
    a,
    b,
  ) => {
    storage?.work.debit("operations");
    return middleOf(a, longest) - middleOf(b, longest) || a - b;
  });
  return half;
}
