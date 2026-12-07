import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A support interval's blended posture's achieved pin and its clear floor
 * height.
 */
export interface ISupportPinFloor {
  /**
   * Achieved pin of the unshifted direct posture, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * The smallest world root height keeping the direct colliders above the
   * floor, metres.
   */
  floor: number;
}
