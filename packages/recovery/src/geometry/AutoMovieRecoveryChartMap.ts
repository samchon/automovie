import type { IAutoMovieRecoveryChartMap } from "@automovie/interface";

import { parameterizeRecoveryChart } from "../internal/chart-topology/parameterizeRecoveryChart";

/**
 * Private Dirichlet parameterization of an observed triangulated chart.
 * Original source incidence is used only by observation and never returned.
 */
export namespace AutoMovieRecoveryChartMap {
  /**
   * Parameterizes a chart with a positive Laplacian and fixed unit-square
   * anchors.
   *
   * Anchor every connected component and supply a positive tolerance and
   * iteration cap per axis. Invalid inputs throw. An exhausted cap can return
   * unqualified coordinates with residual and triangle diagnostics.
   */
  export function parameterize(
    input: IAutoMovieRecoveryChartMap.IInput,
  ): IAutoMovieRecoveryChartMap.IResult {
    return parameterizeRecoveryChart(input);
  }
}
