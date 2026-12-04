import type { IAutoMovieMotionHumanPreparedLimb, IAutoMovieMotionHumanPreparedInput } from "@automovie/interface";

/**
 * A limb keyed along its trajectory, and the live input its goal rides.
 */
export interface IKeyedLimb {
  track: IAutoMovieMotionHumanPreparedLimb;
  inputs: IAutoMovieMotionHumanPreparedInput[];
}
