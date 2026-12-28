import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartFitPrepare,
  IAutoMovieRecoveryChartFitSystem,
  IAutoMovieRecoveryError,
} from "../contracts";

import { createRecoveryChartFitReport } from "./createRecoveryChartFitReport";
import { solveRecoveryChartFit } from "./solveRecoveryChartFit";

/**
 * Solve one assembled chart fit and measure its errors. A caller that decides
 * by the rank of the assembled system can do so before this step. A failed
 * solve keeps its last feasible controls with their report, unqualified.
 */
export function completeRecoveryChartFit(
  input: IAutoMovieRecoveryChartFit.IInput,
  prepared: IAutoMovieRecoveryChartFitPrepare.IResult,
  system: IAutoMovieRecoveryChartFitSystem.IResult,
): IAutoMovieResult<IAutoMovieRecoveryChartFit.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryChartFit.IResult | null> {
  const solution: ReturnType<typeof solveRecoveryChartFit> = solveRecoveryChartFit(
    input,
    prepared,
    system,
  );
  if (!solution.success && solution.value === null)
    return { ...solution, value: null };
  const report: ReturnType<typeof createRecoveryChartFitReport> = createRecoveryChartFitReport(
    input,
    prepared,
    system,
    solution.value!,
  );
  if (!report.success)
    return solution.success
      ? report
      : { ...solution, value: null, errors: [...solution.errors, ...report.errors] };
  if (!solution.success) report.value.qualified = false;
  return { ...solution, value: report.value };
}
