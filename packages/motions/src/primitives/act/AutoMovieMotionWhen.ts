import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingDuration,
} from "@automovie/interface";

/**
 * When something of an act comes: seconds after the moment before it, a time that grows
 * with the distance, or a moment that something else gives, such as a beat.
 *
 * Seconds are wanted and give way to the limits of the bodies. Only 0 holds exactly, for what
 * is so already.
 *
 * Seconds that are drawn by chance make a drawn length, so every later moment moves with
 * them. To let one moment alone spread around its plan, declare the planned moment and a
 * second one that follows it by drawn seconds with the mean 0, name the second one here, and
 * count what comes later from the first one.
 */
export type AutoMovieMotionWhen = IAutoMovieStagingDuration | IAutoMovieInstantReference;
