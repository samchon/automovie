import type { IAutoMovieMotionHumanKiss } from "@automovie/interface";

/**
 * One aim: the kiss's lean and neck flexion, and the head's side bend.
 */
export interface IHeadRestAimAngles extends Omit<
  IAutoMovieMotionHumanKiss.ISolved,
  "miss"
> {
  /**
   * The side bend shared over the neck and the head, degrees.
   */
  tilt: number;
}
