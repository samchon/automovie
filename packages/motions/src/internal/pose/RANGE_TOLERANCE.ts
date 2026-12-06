import { AutoMovieEngineRomTolerance } from "@automovie/engine";

/**
 * How far past a range end a path may lie before it is refused, degrees: the
 * engine's joint-limit tolerance, so a key authored at the end itself passes.
 */
export const RANGE_TOLERANCE: number = AutoMovieEngineRomTolerance;
