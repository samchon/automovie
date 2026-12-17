import { AutoMovieCoreFilmTolerance } from "@automovie/core";

/**
 * How far a retained station may sit from its material point, metres: half
 * the film's site tolerance.
 */
export const SUPPORT_STATION_TOLERANCE: number = AutoMovieCoreFilmTolerance.SITE /
  2;
