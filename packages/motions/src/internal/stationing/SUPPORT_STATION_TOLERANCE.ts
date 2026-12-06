import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

/**
 * How far a retained station may sit from its material point, metres: half
 * the film's site tolerance.
 */
export const SUPPORT_STATION_TOLERANCE: number = AutoMovieEngineFilmTolerance.SITE / 2;
