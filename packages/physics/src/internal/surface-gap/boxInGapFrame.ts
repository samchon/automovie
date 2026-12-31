import { lowerSum } from "../clearance/lowerSum";
import { upperSum } from "../clearance/upperSum";
import { upperFrameProduct } from "./upperFrameProduct";

/**
 * Write the box that holds a box of another frame.
 *
 * @reference J. Arvo, "Transforming axis-aligned bounding boxes", Graphics Gems, 1990
 *
 * @param frame Takes the frame of the box into the wanted one.
 * @param box Least and greatest corner, six numbers.
 * @param at Where they begin in `box`.
 */
export function boxInGapFrame(
  frame: Float64Array,
  box: Float64Array,
  at: number,
  out: Float64Array,
  outOffset: number = 0,
): void {
  for (let axis: number = 0; axis < 3; ++axis) {
    let low: number = frame[9 + axis]!;
    let high: number = low;
    for (let from: number = 0; from < 3; ++from) {
      const share: number = frame[3 * from + axis]!;
      if (share === 0) continue;
      const min = box[at + from + (share < 0 ? 3 : 0)]!;
      const max = box[at + from + (share < 0 ? 0 : 3)]!;
      low = lowerSum(low, -upperFrameProduct(-share, min));
      high = upperSum(high, upperFrameProduct(share, max));
    }
    out[outOffset + axis] = low;
    out[outOffset + axis + 3] = high;
  }
}
