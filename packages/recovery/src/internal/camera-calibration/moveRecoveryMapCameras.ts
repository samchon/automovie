import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import type { IRecoveryMapCameraBlock } from "./IRecoveryMapCameraBlock";
import { createRecoveryMapTangent } from "./createRecoveryMapTangent";
import { stepRecoveryMapPose } from "./stepRecoveryMapPose";
import { stepRecoveryMapSeedPose } from "./stepRecoveryMapSeedPose";

/** Move every camera of a map by its part of one increment. */
export function moveRecoveryMapCameras(
  layout: readonly IRecoveryMapCameraBlock[],
  poses: readonly IAutoMovieRecoveryMapPose[],
  increment: readonly number[],
): IAutoMovieRecoveryMapPose[] {
  return layout.map(
    (
      block: IRecoveryMapCameraBlock,
      view: number,
    ): IAutoMovieRecoveryMapPose => {
      const pose: IAutoMovieRecoveryMapPose = poses[view]!;
      if (block.freedom === "fixed") return pose;
      const step: number[] = increment.slice(
        block.offset,
        block.offset + block.size,
      );
      return block.freedom === "direction"
        ? stepRecoveryMapSeedPose(
            pose,
            createRecoveryMapTangent(pose.translation),
            step,
          )
        : stepRecoveryMapPose(pose, step);
    },
  );
}
