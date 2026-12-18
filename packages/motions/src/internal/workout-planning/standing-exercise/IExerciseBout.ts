import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

/** The repetitions of one standing exercise: its clock, its supports and keys. */
export interface IExerciseBout extends Pick<
  IAutoMovieMotionHumanBase.ISupport<string>,
  "balance" | "contacts" | "flights" | "keys"
> {
  /** The phases before `relax`, with `relax` when the body settles after it. */
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[];
}
