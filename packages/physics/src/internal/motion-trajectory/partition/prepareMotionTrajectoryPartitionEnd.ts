import type { IAutoMovieMotionTrajectoryPartition } from "@automovie/interface";

import { locateMotionTrajectoryPartitionLeaf } from "./locateMotionTrajectoryPartitionLeaf";

/**
 * An existing interval's exact end, or the controller's new proposal, which
 * becomes its end.
 */
export function prepareMotionTrajectoryPartitionEnd({
  start: t0,
  end: t1,
  leaves,
}: IAutoMovieMotionTrajectoryPartition.IPartition): (
  start: number,
  proposed: number,
) => number {
  return (start: number, proposed: number): number => {
    if (start < t0 || start >= proposed || proposed > t1)
      throw new Error(
        "A trajectory partition query must lie inside its interval",
      );
    const index: number = locateMotionTrajectoryPartitionLeaf(leaves, start);
    if (leaves[index]?.start === start) return leaves[index].end;
    leaves.splice(index, 0, { start, end: proposed });
    return proposed;
  };
}
