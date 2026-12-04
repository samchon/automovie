import type { HumanArmTrajectoryBox } from "../../internal/arm-trajectory/clearance/HumanArmTrajectoryBox";
import {
  isHumanArmTrajectoryBoxSeparated as separated,
} from "../../internal/arm-trajectory/clearance/isHumanArmTrajectoryBoxSeparated";

/**
 * Lower bound on clearance in metres when an axis separates the boxes.
 *
 * The greatest axial gap is at most the Euclidean separation. Apply a
 * relative pad to keep near-boundary pairs in the narrow phase.
 */
export function humanArmTrajectoryBoxGap(
  a: HumanArmTrajectoryBox,
  b: HumanArmTrajectoryBox,
): number {
  return Math.max(
    separated(a.min.x, b.max.x),
    separated(b.min.x, a.max.x),
    separated(a.min.y, b.max.y),
    separated(b.min.y, a.max.y),
    separated(a.min.z, b.max.z),
    separated(b.min.z, a.max.z),
  );
}
