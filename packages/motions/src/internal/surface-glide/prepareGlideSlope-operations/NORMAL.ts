import { AutoMovieEngineQuaternion } from "@automovie/engine";

/**
 * How far the entering boots' material may lie off the slope's plane, metres:
 * a contact site's placement bound (`AutoMovieEngineFilmTolerance.SITE`).
 */

/**
 * Angular agreement required between the material and authored plane.
 */
export const NORMAL: number = Math.cos(
  0.25 * AutoMovieEngineQuaternion.DEG2RAD,
);
