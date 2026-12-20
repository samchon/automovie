import type { IAutoMovieMotionTrajectoryPartition } from "@automovie/interface";

import { locateMotionTrajectoryPartitionLeaf } from "./locateMotionTrajectoryPartitionLeaf";

/**
 * Bisect the rejected interval until its duration meets the controller's
 * positive maximum step, or once when that is omitted. False means an invalid
 * reduction or exhausted strict midpoint.
 */
export function prepareMotionTrajectoryPartitionSplit({
  leaves,
}: IAutoMovieMotionTrajectoryPartition.IPartition): (
  start: number,
  maximumStep?: number,
) => boolean {
  return (start: number, maximumStep?: number): boolean => {
    const index: number = locateMotionTrajectoryPartitionLeaf(leaves, start);
    const leaf: IAutoMovieMotionTrajectoryPartition.ILeaf | undefined =
      leaves[index];
    if (leaf?.start !== start) return false;
    const limit: number = maximumStep ?? (leaf.end - start) / 2;
    if (limit <= 0 || limit >= leaf.end - start) return false;
    do {
      const middle: number = start + (leaf.end - start) / 2;
      if (start >= middle || middle >= leaf.end) return false;
      leaves.splice(index + 1, 0, { start: middle, end: leaf.end });
      leaf.end = middle;
    } while (leaf.end - start > limit);
    return true;
  };
}
