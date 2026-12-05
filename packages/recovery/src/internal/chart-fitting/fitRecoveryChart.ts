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
 * Fits a registered bicubic chart to weighted position and gradient
 * observations.
 *
 * Controls use millimetres. Supply an ordered enclosure, valid chart addresses
 * and positive tolerances. Wrong input throws. Unqualified fits retain
 * residual, rank and projected-gradient diagnostics.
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
