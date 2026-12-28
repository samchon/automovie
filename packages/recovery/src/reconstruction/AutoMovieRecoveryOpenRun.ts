import type {
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryAnalyticRealization,
  IAutoMovieRecoveryLocalContinuationPreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenContinuation,
  IAutoMovieRecoveryOpenReconstruction,
  IAutoMovieRecoveryOpenRunDescription,
} from "../internal/contracts";

import {
  reconstructRecoveryOpenRun,
} from "../internal/artifact-reconstruction/reconstructRecoveryOpenRun";
import type {
  IRecoveryOpenRuns,
} from "../internal/section-connectivity/IRecoveryOpenRuns";
import {
  describeRecoveryOpenRun,
} from "../internal/section-connectivity/describeRecoveryOpenRun";
import {
  normalizeRecoveryOpenPath,
} from "../internal/section-connectivity/normalizeRecoveryOpenPath";
import {
  prepareRecoveryLocalContinuation,
} from "../internal/section-connectivity/prepareRecoveryLocalContinuation";
import {
  prepareRecoveryOpenRuns,
} from "../internal/section-connectivity/prepareRecoveryOpenRuns";

/**
 * Describes and reconstructs open runs from saved section authority.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryOpenRun {
  /**
   * Describes the saved fits in run-address order.
   *
   * Reports the largest estimate in millimetres when all fits qualify. A
   * negative estimate marks missing qualification.
   */
  export function describeOpenRun(
    bundle: IAutoMovieRecoveryMeshSections,
    nodes: IAutoMovieRecoveryOpenRunDescription.INodes,
  ): IAutoMovieRecoveryOpenRunDescription.IResult {
    return describeRecoveryOpenRun(bundle, nodes);
  }

  /**
   * Prepares ordinary continuation after analytic incidence admission.
   *
   * The sidecar covers every adjacent saved station and open arc in saved
   * order. Admitted analytic claims remove their ordinary pairs and unresolved
   * groups. Incomplete, overlapping or invalid incidence throws.
   */
  export function prepareLocalContinuation(
    bundle: IAutoMovieRecoveryMeshSections,
    graph: IAutoMovieRecoveryOpenContinuation,
    analytic?: IAutoMovieRecoveryAnalyticRealization,
  ): IAutoMovieRecoveryLocalContinuationPreparation.IResult {
    return prepareRecoveryLocalContinuation(bundle, graph, analytic);
  }

  /**
   * Reconstructs open surfaces in metres from saved cubics.
   *
   * Supply complete adjacent incidence, positive sampling spacing in
   * millimetres and at least four vertices per run. Malformed admission throws.
   * Later generation failures remain in the run report.
   */
  export function reconstructOpen(
    bundle: IAutoMovieRecoveryMeshSections,
    graph: IAutoMovieRecoveryOpenContinuation,
  ): IAutoMovieRecoveryOpenReconstruction.IResult {
    return reconstructRecoveryOpenRun(bundle, graph);
  }

  /**
   * Prepares bidirectional incidence for ordinary saved open runs.
   *
   * Use a complete sidecar. Retains section and arc identity, pair order and
   * reversal. Invalid incidence throws.
   */
  export function prepareOpenRuns(
    bundle: IAutoMovieRecoveryMeshSections,
    graph: IAutoMovieRecoveryOpenContinuation,
  ): IRecoveryOpenRuns {
    return prepareRecoveryOpenRuns(bundle, graph);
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
