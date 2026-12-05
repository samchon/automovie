import type { IAutoMovieMotionClock } from "@automovie/interface";

import type { IHumanTrunkPoseShape } from "./IHumanTrunkPoseShape";

/**
 * A crouch over two windows of a clock.
 */
export interface IHumanTrunkPoseCrouch extends IHumanTrunkPoseShape {
  /**
   * The action's clock.
   */
  clock: IAutoMovieMotionClock;

  /**
   * The instants the body starts sinking and is lowest at.
   */
  rise: readonly [string, string];

  /**
   * The instants the body starts rising and stands again at.
   */
  fall: readonly [string, string];
}
