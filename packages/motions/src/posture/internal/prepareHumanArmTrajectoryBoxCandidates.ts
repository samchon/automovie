import type { HumanArmTrajectoryBox } from "./HumanArmTrajectoryBox";
import { humanArmTrajectoryBoxGap } from "./humanArmTrajectoryBoxGap";
import {
  isHumanArmTrajectoryBoxSeparated as separated,
} from "../../internal/arm-trajectory/clearance/isHumanArmTrajectoryBoxSeparated";

/**
 * Prepare candidate lookup against boxes ordered by their first X endpoint.
 *
 * Stop the scan where that endpoint passes the query's expanded interval.
 * Test the full boxes for the pairs left on X, as in FCL's sweep and prune
 * (ae86ecd, `include/fcl/broadphase/broadphase_SaP-inl.h`).
 */
export function prepareHumanArmTrajectoryBoxCandidates(
  boxes: readonly HumanArmTrajectoryBox[],
): (moving: HumanArmTrajectoryBox, floor: number) => ReadonlySet<number> {
  const order: number[] = boxes
    .map((_: HumanArmTrajectoryBox, index: number): number => index)
    .sort((a: number, b: number): number =>
      boxes[a]!.min.x - boxes[b]!.min.x,
    );
  return (moving: HumanArmTrajectoryBox, floor: number): ReadonlySet<number> => {
    const candidates: Set<number> = new Set();
    for (const index of order) {
      const fixed: HumanArmTrajectoryBox = boxes[index]!;
      if (separated(fixed.min.x, moving.max.x) > floor) break;
      if (humanArmTrajectoryBoxGap(fixed, moving) <= floor)
        candidates.add(index);
    }
    return candidates;
  };
}
