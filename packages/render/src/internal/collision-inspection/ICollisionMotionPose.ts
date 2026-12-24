import type { IAutoMovieSubjectBox } from "@automovie/interface";

import type { ICollisionMotionPoint } from "./ICollisionMotionPoint";

/**
 * A part's features and world box at one instant.
 */
export interface ICollisionMotionPose {
  /**
   * Feature points in world metres.
   */
  readonly points: readonly ICollisionMotionPoint[];
  /**
   * World bounds at the instant.
   */
  readonly box: IAutoMovieSubjectBox;
}
