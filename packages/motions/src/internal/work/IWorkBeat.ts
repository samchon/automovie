import type {
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

/** One stretch of a longer work: its phases and what is done on them. */
export interface IWorkBeat {
  readonly phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[];
  readonly operations: readonly IAutoMovieMotionHumanOperand<string>[];
}
