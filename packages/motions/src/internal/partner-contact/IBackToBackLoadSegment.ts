import type { IAutoMovieResolveCenterOfMass } from "@automovie/interface";

/**
 * A segment's bone and mass.
 */
export type IBackToBackLoadSegment = Pick<
  IAutoMovieResolveCenterOfMass.ISegment,
  "bone" | "mass"
>;
