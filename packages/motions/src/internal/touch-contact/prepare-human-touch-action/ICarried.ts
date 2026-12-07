import type { IAutoMovieMotionHumanArmCarry } from "@automovie/interface";

/**
 * The declared rests of the first hand's arm and of the other's.
 */
export interface ICarried {
  first: IAutoMovieMotionHumanArmCarry.ICarryRest[];
  other: IAutoMovieMotionHumanArmCarry.ICarryRest[];
}
