import type { IAutoMovieMotionHumanSurface } from "@automovie/interface";

/**
 * Authored duration and speed of the glide, with an optional stop.
 */
export type ISurfaceGlideClockInput = Pick<
  IAutoMovieMotionHumanSurface.ISnowGlideParams,
  "duration" | "speed" | "stop"
>;
