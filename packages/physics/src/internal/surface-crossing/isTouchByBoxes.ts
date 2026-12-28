import { boundBoxGap } from "../surface-gap/boundBoxGap";
import { boundGapRounding } from "../surface-gap/boundGapRounding";
import type { ICrossingSlot } from "./ICrossingSlot";

/**
 * Whether the boxes of two bodies alone prove that neither lies deeper in the other than the
 * tolerance, which is a touch under every law.
 *
 * What both bodies hold lies in the layer that their boxes share along an axis. From a place of
 * one in the other the way along that axis leaves the other one within the layer, so no depth
 * exceeds its thickness. An open surface has no inside, so its cut is measured instead.
 */
export function isTouchByBoxes(
  one: ICrossingSlot,
  other: ICrossingSlot,
  tolerance: number,
): boolean {
  if (!one.shape.stated.closed || !other.shape.stated.closed) return false;
  const unsure: number =
    one.error +
    other.error +
    boundGapRounding(one.extent, one.place) +
    boundGapRounding(other.extent, other.place);
  return (
    unsure - boundBoxGap(one.extent, one.place, other.extent, other.place) <= tolerance
  );
}
