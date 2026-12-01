import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

/*
 * A fixed P/q/A snapshot with a synchronous changing-bounds solve. Rebuild it
 * to change matrix values, dimensions, row order or coefficient order.
 */
export interface IHumanQuadraticModelModel {
  /*
   * Solve this numeric snapshot with current ordered row intervals.
   * Parameter bounds: One current interval, optional weight and key per original
   * row; coefficient members on structural subtypes are not read.
   * Parameter warm: Optional compatible caller-owned unscaled iterates, left
   * unchanged.
   * Parameter duals: Optional multiplier of each row when warm is absent.
   * Returns: Fresh caller-owned unscaled iterates and current diagnostics.
   * For malformed intervals, incompatible warm data or
   * nonfinite computation.
   */
  solve(
    bounds: readonly Pick<
      IAutoMovieMotionHumanQuadraticProgram.IRow,
      SolveBoundsItem
    >[],
    warm?: IAutoMovieMotionHumanQuadraticProgram.IState,
    duals?: readonly (number | undefined)[],
  ): IAutoMovieMotionHumanQuadraticProgram.IState;
}

type SolveBoundsItem = "l" | "u" | "weight" | "key";
