import type { IAutoMovieMotionPropLaunch } from "@automovie/interface";

/** The publication owning the prop at a film second. */
export type HumanPropLaunchRead = (
  time: number,
) => IAutoMovieMotionPropLaunch | undefined;
