import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

/**
 * A swing evaluated at its normalized time from toe-off to heel strike.
 */
export type ReadSwing = (ratio: number) => IAutoMovieMotionHumanWalkFoot.IFoot;
