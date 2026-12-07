import type { AutoMovieInspectionShade } from "@automovie/interface";

/**
 * Every shade, keyed so the compiler refuses a list that misses one.
 */
export const SHADES: Record<AutoMovieInspectionShade, true> = {
  beauty: true,
  depth: true,
  mask: true,
  normal: true,
  outline: true,
  pose: true,
  albedo: true,
  graphics: true,
  clay: true,
  faces: true,
};
