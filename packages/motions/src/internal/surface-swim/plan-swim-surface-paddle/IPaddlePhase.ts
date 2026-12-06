import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

/** A key reached at a share of the cycle, with the mouth's air there. */
export interface IPaddlePhase {
  ratio: number;
  key: IAutoMovieMotionHumanExerciseKey.IKey;
  air: number;
}
