import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/** The `entry` of `IBoarding`. */
export interface IClimbStairsCarryBoardingEntry {
  /**
   * Each foot's ankle.
   */
  feet: Record<
    AutoMovieHumanSide,
    Pick<IAutoMovieMotionHumanEntryState.IFoot, "ankle">
  >;
}
