import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * The record of `IPlanFrameAtTilt`'s site.
 */
export type IPlanFrameAtTilt = {
  pitch: number;
  joints: IAutoMovieMotionHumanPosture["joints"];
};
