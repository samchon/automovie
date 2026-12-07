import type {
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The carry of a foot at a second, of a goal's point there.
 */
export type FootCarry = (
  ratio: number,
  anchor: IAutoMovieVector3,
  now: IAutoMovieMotionHumanSupportCarry.ICarry,
) => IAutoMovieMotionHumanSupportCarry.ICarry;
