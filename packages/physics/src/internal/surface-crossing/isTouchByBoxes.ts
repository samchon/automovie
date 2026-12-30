import { upperSum } from "../clearance/upperSum";
import { boundBoxGap } from "../surface-gap/boundBoxGap";
import { boundGapRounding } from "../surface-gap/boundGapRounding";
import type { ICrossingSlot } from "./ICrossingSlot";

/**
 * Whether the boxes of two surfaces in their own frames alone prove that neither lies deeper in
 * the other than the tolerance, which is a touch under every law.
 *
 * Boxes that keep apart prove it of any two surfaces. What two bodies hold both lies in the
 * layer that their boxes share along an axis. From a place of one in the other the way along
 * that axis leaves the other one within the layer, so no depth exceeds its thickness. An open
 * surface has no inside, so where it shares a layer its cut is measured instead.
 */
export function isTouchByBoxes(
  one: ICrossingSlot,
  other: ICrossingSlot,
  tolerance: number,
): boolean {
  const closed: boolean = one.shape.stated.closed && other.shape.stated.closed;
  // The stored boxes already include vertex error and cover every posed coordinate.
  if (closed)
    for (let axis: number = 0; axis < 3; ++axis)
      if (
        upperSum(one.box[axis + 3]!, -other.box[axis]!) <= tolerance ||
        upperSum(other.box[axis + 3]!, -one.box[axis]!) <= tolerance
      )
        return true;
  const unsure: number = upperSum(
    upperSum(one.error, other.error),
    upperSum(boundGapRounding(one.extent, one.place), boundGapRounding(other.extent, other.place)),
  );
  const gap: number = boundBoxGap(one, other);
  return gap > unsure || (closed && upperSum(unsure, -gap) <= tolerance);
}
