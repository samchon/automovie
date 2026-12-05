import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

/**
 * A solve's end: its state, and whether it met `ACCURACY`.
 */
export interface IHumanQuadraticInteriorRunResult {
  /**
   * The state; undefined where the solve failed.
   */
  state: IAutoMovieMotionHumanQuadraticProgram.IState | undefined;
  /**
   * Whether it met `ACCURACY`.
   */
  converged: boolean;
}
