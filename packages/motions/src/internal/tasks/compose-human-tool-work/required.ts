import type { IAutoMovieMotionHumanSeated } from "@automovie/interface";

/**
 * The seat a seated base needs.
 */
export function required(
  seat: IAutoMovieMotionHumanSeated.ISeat | undefined,
): IAutoMovieMotionHumanSeated.ISeat {
  if (seat === undefined)
    throw new Error("A seated tool base needs the seat it sits on.");
  return seat;
}
