import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryError,
} from "../contracts";

import { settleRecoveryInput } from "../operation-settings/settleRecoveryInput";
import { completeRecoveryChartFit } from "./completeRecoveryChartFit";
import { prepareRecoveryChartFitSystem } from "./prepareRecoveryChartFitSystem";

/**
 * Fits a registered bicubic chart to weighted position and gradient
 * observations.
 *
 * Controls use millimetres. Supply an ordered enclosure and valid chart
 * addresses. Refused fits retain available residual, rank and
 * projected-gradient diagnostics.
 */
export function fitRecoveryChart(
  input: IAutoMovieRecoveryChartFit.IInput,
): IAutoMovieResult<IAutoMovieRecoveryChartFit.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryChartFit.IResult | null> {
  return settleRecoveryInput(
    input,
    ["toleranceMm", "gradientTolerance", "maxIterations"],
    fit,
  );
}

function fit(
  input: IAutoMovieRecoveryChartFit.IInput,
): IAutoMovieResult<IAutoMovieRecoveryChartFit.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryChartFit.IResult | null> {
  const assembled: ReturnType<typeof prepareRecoveryChartFitSystem> = prepareRecoveryChartFitSystem(
    input,
  );
  if (!assembled.success) return assembled;
  return completeRecoveryChartFit(
    input,
    assembled.value.prepared,
    assembled.value.system,
  );
}
