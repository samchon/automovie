import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

/** One repeated phase step after resolving its hold duration in seconds. */
export interface IRepeatedHumanPhase<
  Value,
> extends IAutoMovieMotionHumanPhases.IRepeatedStep<Value> {
  hold: number;
}
