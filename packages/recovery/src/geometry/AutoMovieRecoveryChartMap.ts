import type { IAutoMovieRecoveryChartMap } from "@automovie/interface";
import { parameterizeRecoveryChart } from "../internal/chart-topology/parameterizeRecoveryChart";

/**
 * Private Dirichlet parameterization of an observed triangulated chart.
 * Original source incidence is used only by observation and never returned.
 */
export namespace AutoMovieRecoveryChartMap {
  /**
   * Parameterize an admitted chart with a positive graph Laplacian and fixed
   * unit-square UV coordinates. Supply an anchor for every connected component,
   * a positive finite residual tolerance and a positive safe-integer iteration
   * cap per axis. Invalid incidence, anchors or budgets throw. A valid run that
   * exhausts its cap can return unqualified coordinates with its measured
   * residual and original triangle diagnostics.
   */
  export function parameterize(
    input: IAutoMovieRecoveryChartMap.IInput,
  ): IAutoMovieRecoveryChartMap.IResult {
    return parameterizeRecoveryChart(input);
  }
}
