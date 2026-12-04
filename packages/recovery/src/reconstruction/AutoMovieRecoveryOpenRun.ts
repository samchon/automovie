import type {
  IAutoMovieCubicBezierCurve64,
  IAutoMovieRecoveryAnalyticRealization,
  IAutoMovieRecoveryLocalContinuationPreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenContinuation,
  IAutoMovieRecoveryOpenReconstruction,
  IAutoMovieRecoveryOpenRunDescription,
} from "@automovie/interface";
import {
  reconstructRecoveryOpenRun,
} from "../internal/artifact-reconstruction/reconstructRecoveryOpenRun";
import {
  describeRecoveryOpenRun,
} from "../internal/section-connectivity/describeRecoveryOpenRun";
import type {
  IRecoveryOpenRuns,
} from "../internal/section-connectivity/IRecoveryOpenRuns";
import {
  normalizeRecoveryOpenPath,
} from "../internal/section-connectivity/normalizeRecoveryOpenPath";
import {
  prepareRecoveryLocalContinuation,
} from "../internal/section-connectivity/prepareRecoveryLocalContinuation";
import {
  prepareRecoveryOpenRuns,
} from "../internal/section-connectivity/prepareRecoveryOpenRuns";

/** Describes and reconstructs open runs from saved section authority. */
export namespace AutoMovieRecoveryOpenRun {
  /**
   * Reports the saved curve names and fitting quality for an addressed run.
   *
   * Each address identifies a saved section and its open arc. The result
   * follows the address order and gives span count, missed targets and the
   * largest millimetre estimate when all fits have qualified estimates.
   * Negative estimates preserve the missing qualification as a diagnostic.
   */
  export function describeOpenRun(
    bundle: IAutoMovieRecoveryMeshSections,
    nodes: IAutoMovieRecoveryOpenRunDescription.INodes,
  ): IAutoMovieRecoveryOpenRunDescription.IResult {
    return describeRecoveryOpenRun(bundle, nodes);
  }

  /**
   * Prepares ordinary continuation maps after applying analytic ownership.
   *
   * The sidecar must address every adjacent saved station and each open arc.
   * Both endpoints, direction flags and orientation rows refer to the saved
   * section order. Analytic claims remove the corresponding ordinary pairs and
   * unresolved groups only after incidence admission. Incomplete, overlapping
   * or invalid incidence throws.
   */
  export function prepareLocalContinuation(
    bundle: IAutoMovieRecoveryMeshSections,
    graph: IAutoMovieRecoveryOpenContinuation,
    analytic?: IAutoMovieRecoveryAnalyticRealization,
  ): IAutoMovieRecoveryLocalContinuationPreparation.IResult {
    return prepareRecoveryLocalContinuation(bundle, graph, analytic);
  }

  /**
   * Reconstructs source-free open surfaces in metres from saved cubics.
   *
   * Supply complete adjacent incidence, finite positive sampling spacing in
   * millimetres and a safe-integer vertex budget of at least four per run. Each
   * run uses a shared normalized path phase and axial station chart.
   * Generation errors for a valid run remain in its report. Malformed
   * continuation admission throws before reconstruction starts.
   */
  export function reconstructOpen(
    bundle: IAutoMovieRecoveryMeshSections,
    graph: IAutoMovieRecoveryOpenContinuation,
  ): IAutoMovieRecoveryOpenReconstruction.IResult {
    return reconstructRecoveryOpenRun(bundle, graph);
  }

  /**
   * Prepares outgoing and incoming edges for ordinary open runs.
   *
   * Supply a complete saved sidecar, a positive physical tolerance and the
   * requested quadratic or ruled operator. Each incidence is addressed by its
   * section and arc, and retains the pair order and reversal flag. Unsupported
   * groups remain explicit counts. Invalid admission throws.
   */
  export function prepareOpenRuns(
    bundle: IAutoMovieRecoveryMeshSections,
    graph: IAutoMovieRecoveryOpenContinuation,
    operator: "quadratic" | "ruled",
  ): IRecoveryOpenRuns {
    return prepareRecoveryOpenRuns(bundle, graph, operator);
  }
  /**
   * Normalizes the phase widths of one saved open millimetre cubic.
   *
   * Pass true to reverse both span order and the controls within each span. The
   * returned phase widths cover the unit interval while coefficient coordinates
   * stay in millimetres. Closed or unrepresentable phases throw.
   */
  export function normalizePath(
    curve: IAutoMovieCubicBezierCurve64,
    reverse: boolean,
  ): IAutoMovieCubicBezierCurve64 {
    return normalizeRecoveryOpenPath(curve, reverse);
  }
}
