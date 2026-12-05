import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import type { IHumanQuadraticInitial } from "./IHumanQuadraticInitial";
import type { IHumanQuadraticSolveResult } from "./IHumanQuadraticSolveResult";

/**
 * A fixed P/q/A snapshot with a synchronous changing-bounds solve. Rebuild it
 * to change matrix values, dimensions, row order or coefficient order.
 */
export interface IHumanQuadraticModelModel {
  /**
   * Solve this numeric snapshot with current ordered row intervals.
   *
   * @param bounds One current interval, optional weight and key per original
   *   row; coefficient members on structural subtypes are not read.
   * @param warm Optional compatible caller-owned unscaled iterates, left
   *   unchanged.
   * @param duals Optional multiplier of each row when warm is absent.
   * @param initial The preceding solve's initial factor on this model.
   * @returns Fresh unscaled iterates, diagnostics and the factor of the
   *   initial step sizes for the next solve of this model.
   * @throws {RangeError} For another row count, an empty interval, a negative
   *   weight or a warm start of other dimensions.
   */
  solve(
    bounds: readonly Pick<
      IAutoMovieMotionHumanQuadraticProgram.IRow,
      SolveBoundsItem
    >[],
    warm?: IAutoMovieMotionHumanQuadraticProgram.IState,
    duals?: readonly (number | undefined)[],
    initial?: IHumanQuadraticInitial,
  ): IHumanQuadraticSolveResult;
}

type SolveBoundsItem = "l" | "u" | "weight" | "key";
