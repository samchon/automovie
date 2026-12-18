import type { IAutoMovieMotionHumanExercise } from "@automovie/interface";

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
