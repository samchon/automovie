import type {
  IAutoMovieRecoveryChartSurface,
} from "@automovie/interface";
import { fitRecoveryChartSurface } from "../internal/chart-fitting/fitRecoveryChartSurface";


/**
 * Private four-sided disk observations to a jointly fitted bicubic coefficient
 * atlas. Boundary paths are ordered bottom/right/top/left, with bottom and top
 * increasing u and left and right increasing v. Accepted fitter parameters,
 * rather than input chord fractions, register the private boundary observations
 * to their fitted curves. Shared coefficient identities give C0 continuity
 * only; transverse derivatives, injectivity, source creases and continuous
 * source distance remain unqualified. Unavailable rank diagnostics do not
 * forbid a finite exploratory residual refit when physical-area rows support
 * every unknown and numerical convergence passes. Known rank deficiency remains
 * separate; only a lower original area RMS can replace the preceding area
 * candidate, and point fallback cannot replace it. Optional source PL
 * physical-gradient rows constrain observed slopes softly; they neither impose
 * exact cross-chart G1 nor certify the original embedding.
 */
export namespace AutoMovieRecoveryChartSurface {
  /**
   * Fit one observed orientable disk with four ordered boundary paths in
   * millimetres. Paths include shared endpoint indices, in bottom, right, top
   * and left order with increasing chart parameters. Supply a complete shared
   * boundary authority or let the owner fit each path. Report numerical fit and
   * map qualifications independently.
   */
  export function fit(
    input: IAutoMovieRecoveryChartSurface.IFitInput,
  ): IAutoMovieRecoveryChartSurface.IFitResult {
    return fitRecoveryChartSurface(input);
  }
}
