import type {
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartFitPrepare,
  IAutoMovieRecoveryChartFitSolve,
  IAutoMovieRecoveryChartFitSystem,
} from "@automovie/interface";
import { prepareRecoveryChartFit } from "./prepareRecoveryChartFit";
import { createRecoveryChartFitReport } from "./createRecoveryChartFitReport";
import { createRecoveryChartFitSystem } from "./createRecoveryChartFitSystem";
import { solveRecoveryChartFit } from "./solveRecoveryChartFit";

/**
 * Fit a prepared registered bicubic chart to weighted observed positions and
 * optional physical-gradient rows. Input and returned controls use
 * millimetres. Supply an ordered enclosure, fitting and validation points,
 * valid local UV and patch addresses, and positive fit tolerances with a safe
 * iteration cap. Invalid input throws. Valid outputs retain residual, rank
 * and projected-gradient diagnostics even when the chart remains
 * unqualified.
 */
export function fitRecoveryChart(
  input: IAutoMovieRecoveryChartFit.IInput,
): IAutoMovieRecoveryChartFit.IResult {
  const prepared: IAutoMovieRecoveryChartFitPrepare.IResult =
    prepareRecoveryChartFit(input);
  const system: IAutoMovieRecoveryChartFitSystem.IResult =
    createRecoveryChartFitSystem(input, prepared);
  const solution: IAutoMovieRecoveryChartFitSolve.IResult =
    solveRecoveryChartFit(input, prepared, system);
  return createRecoveryChartFitReport(
    input,
    prepared,
    system,
    solution,
  );
}
