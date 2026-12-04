import type {
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartFitPrepare,
  IAutoMovieRecoveryChartFitSolve,
  IAutoMovieRecoveryChartFitSystem,
} from "@automovie/interface";

import { AutoMovieRecoveryObservation } from "../observation/AutoMovieRecoveryObservation";

/**
 * Joint Bernstein fitting with fixed shared coefficients and explicit box
 * constraints.
 */
export namespace AutoMovieRecoveryChartFit {
  /**
   * Fit a prepared registered bicubic chart to weighted observed positions and
   * optional physical-gradient rows. Input and returned controls use
   * millimetres. Supply an ordered enclosure, fitting and validation points,
   * valid local UV and patch addresses, and positive fit tolerances with a safe
   * iteration cap. Invalid input throws. Valid outputs retain residual, rank
   * and projected-gradient diagnostics even when the chart remains
   * unqualified.
   */
  export function fit(
    input: IAutoMovieRecoveryChartFit.IInput,
  ): IAutoMovieRecoveryChartFit.IResult {
    const prepared: IAutoMovieRecoveryChartFitPrepare.IResult =
      AutoMovieRecoveryObservation.prepareChartFit(input);
    const system: IAutoMovieRecoveryChartFitSystem.IResult =
      AutoMovieRecoveryObservation.createChartFitSystem(input, prepared);
    const solution: IAutoMovieRecoveryChartFitSolve.IResult =
      AutoMovieRecoveryObservation.solveChartFit(input, prepared, system);
    return AutoMovieRecoveryObservation.createChartFitReport(
      input,
      prepared,
      system,
      solution,
    );
  }
}
