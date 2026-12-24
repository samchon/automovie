import type { IAutoMovieInstantReference, IAutoMovieStagingDuration } from "@automovie/interface";

/**
 * When something of an act comes: seconds after the moment before it, a time that grows
 * with the distance, or a moment that something else gives, such as a beat.
 *
 * Seconds are wanted and give way to the limits of the bodies.
 */
export type AutoMovieMotionWhen = IAutoMovieStagingDuration | IAutoMovieInstantReference;
