import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The group node's own origin, which every local offset is measured about.
 *
 * Frozen because one object stands in two of the engine's parameter slots at
 * once, and every unit in the scene shares it: a caller that ever wrote through
 * either slot would move the origin of every crowd at the same time.
 */
export const ROOT_ORIGIN: IAutoMovieVector3 = Object.freeze({
  x: 0,
  y: 0,
  z: 0,
});
