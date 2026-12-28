import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryError,
} from "../internal/contracts";

import { fitRecoveryChart } from "../internal/chart-fitting/fitRecoveryChart";

/**
 * Joint Bernstein fitting with fixed shared coefficients and explicit box
 * constraints.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryChartFit {
  /**
   * Fits a registered bicubic chart to weighted position and gradient
   * observations.
   *
   * Controls use millimetres. Supply an ordered enclosure and valid UV and patch
   * addresses. A tolerance or iteration cap without a meaning is assumed and
   * named. A refused fit retains residual, rank and projected-gradient
   * diagnostics when a usable candidate exists.
   */
  export function fit(
    input: IAutoMovieRecoveryChartFit.IInput,
  ): IAutoMovieResult<IAutoMovieRecoveryChartFit.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryChartFit.IResult | null> {
    return fitRecoveryChart(input);
  }
}
