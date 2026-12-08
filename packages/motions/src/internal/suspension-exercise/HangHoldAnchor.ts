import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetSurface,
} from "@automovie/interface";

/**
 * What a hang's hold is anchored on: an entity's site, or the floor under a
 * point.
 */
export type HangHoldAnchor =
  | IAutoMovieMotionFrameTargetSite
  | IAutoMovieMotionFrameTargetSurface;
