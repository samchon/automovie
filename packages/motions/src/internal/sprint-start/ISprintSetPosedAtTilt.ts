import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * The record of `ISprintSetPosedAtTilt`'s site.
 */
export type ISprintSetPosedAtTilt = {
  pitch: number;
  joints: IAutoMovieMotionHumanPosture["joints"];
};
