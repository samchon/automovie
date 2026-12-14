import { AutoMovieCoreQuaternion } from "@automovie/core";

/**
 * How far the entering boots' material may lie off the slope's plane, metres:
 * a contact site's placement bound (`AutoMovieCoreFilmTolerance.SITE`).
 */

/**
 * Angular agreement required between the material and authored plane.
 */
export const NORMAL: number = Math.cos(
  0.25 * AutoMovieCoreQuaternion.DEG2RAD,
);
