import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

/** A phase's length as authored, keyed by the clock instant that opens it. */
export interface IPhaseTimingAxis {
  /** The clock instant that opens the phase. */
  opening: string;

  /** The props field the length came from, for refusals. */
  axis: string;

  /** The length. */
  length: IAutoMovieMotionHumanPhases.Length;
}
