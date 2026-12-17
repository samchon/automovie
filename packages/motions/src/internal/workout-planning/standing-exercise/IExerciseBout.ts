import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExercise,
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

/** What a bout is declared from. */
export interface IExerciseBoutProps extends Pick<
  IAutoMovieMotionHumanExercise.IParams,
  "depth" | "kind" | "on"
> {
  /** Whole repetitions. */
  count: number;

  /** The lead side, or the first one of an alternating exercise. */
  side: "left" | "right";

  /** The seconds of the moving spans and of the pause between them. */
  tempo: IAutoMovieMotionHumanExercise.ITempo;

  /** Seconds paused on top. */
  top: number;
}
