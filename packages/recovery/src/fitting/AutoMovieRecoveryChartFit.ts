import type {
  IAutoMovieRecoveryChartFit,
} from "@automovie/interface";

import { fitRecoveryChart } from "../internal/chart-fitting/fitRecoveryChart";

/**
 * Joint Bernstein fitting with fixed shared coefficients and explicit box
 * constraints.
 */
export namespace AutoMovieRecoveryChartFit {
  /**
   * Fits a registered bicubic chart to weighted position and gradient
   * observations.
   *
   * Controls use millimetres. Supply an ordered enclosure, valid UV and patch
   * addresses, and positive tolerances with a safe iteration cap. Invalid input
   * throws. Unqualified fits retain residual, rank and projected-gradient
   * diagnostics.
   */
  export function fit(
    input: IAutoMovieRecoveryChartFit.IInput,
  ): IAutoMovieRecoveryChartFit.IResult {
    return fitRecoveryChart(input);
  }
}
