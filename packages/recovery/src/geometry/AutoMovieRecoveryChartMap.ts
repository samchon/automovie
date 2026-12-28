import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartMap,
  IAutoMovieRecoveryError,
} from "../internal/contracts";

import { parameterizeRecoveryChart } from "../internal/chart-topology/parameterizeRecoveryChart";

/**
 * Private Dirichlet parameterization of an observed triangulated chart.
 * Original source incidence is used only by observation and never returned.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryChartMap {
  /**
   * Parameterizes a chart with a positive Laplacian and fixed unit-square
   * anchors.
   *
   * Anchor every connected component. A tolerance or iteration cap without a
   * meaning is assumed and named. An exhausted cap can return
   * unqualified coordinates with residual and triangle diagnostics.
   */
  export function parameterize(
    input: IAutoMovieRecoveryChartMap.IInput,
  ): IAutoMovieResult<IAutoMovieRecoveryChartMap.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryChartMap.IResult | null> {
    return parameterizeRecoveryChart(input);
  }
}
