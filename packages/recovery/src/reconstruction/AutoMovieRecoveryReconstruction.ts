import type { AutoMovieGeometryMetaball } from "@automovie/geometry";
import type {
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieReconstructRecovery,
  IAutoMovieRecoveryAnalyticPublication,
  IAutoMovieRecoveryAnalyticRealization,
  IAutoMovieRecoveryAnalyticRealizationInput,
  IAutoMovieRecoveryAnnularChart,
  IAutoMovieRecoveryAtlasCompilation,
  IAutoMovieRecoveryChartPatchBudgetFailure,
  IAutoMovieRecoveryDomainLedger,
  IAutoMovieRecoveryEventChartInput,
  IAutoMovieRecoveryEventCompilationPolicy,
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventDomainCompilation,
  IAutoMovieRecoveryFieldComplex,
  IAutoMovieRecoveryFieldComplexInput,
  IAutoMovieRecoveryFieldComplexPolicy,
  IAutoMovieRecoveryInputHashes,
  IAutoMovieRecoveryMetaball,
  IAutoMovieRecoveryNamedDomainsDescription,
  IAutoMovieRecoveryNativeChartCompilation,
  IAutoMovieRecoveryOpenContinuation,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryReconstructedModel,
  IAutoMovieRecoveryReconstruction,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoveryTensorFamiliesInput,
  IAutoMovieRecoveryTensorRealization,
} from "../internal/contracts";

import {
  applyRecoveryAnalyticPublication,
} from "../internal/artifact-reconstruction/applyRecoveryAnalyticPublication";
import {
  describeRecoveryDomains,
} from "../internal/artifact-reconstruction/describeRecoveryDomains";
import {
  describeRecoveryNamedDomains,
} from "../internal/artifact-reconstruction/describeRecoveryNamedDomains";
import * as reconstructRecoveryModule from "../internal/artifact-reconstruction/reconstructRecovery";
import {
  reconstructRecoveryModel,
} from "../internal/artifact-reconstruction/reconstructRecoveryModel";
import {
  assembleRecoveryFieldComplex,
} from "../internal/atlas-compilation/assembleRecoveryFieldComplex";
import { compileRecoveryAtlas } from "../internal/atlas-compilation/compileRecoveryAtlas";
import {
  compileRecoveryEventDomain,
} from "../internal/atlas-compilation/compileRecoveryEventDomain";
import {
  compileRecoveryNativeNamedChart,
} from "../internal/atlas-compilation/compileRecoveryNativeNamedChart";
import {
  prepareRecoveryAnnularCompilation,
} from "../internal/atlas-compilation/prepareRecoveryAnnularCompilation";
import {
  realizeRecoveryAnalyticDomains,
} from "../internal/atlas-compilation/realizeRecoveryAnalyticDomains";
import {
  realizeRecoveryTensorFamilies,
} from "../internal/atlas-compilation/realizeRecoveryTensorFamilies";
import * as compareMetaballsModule from "../internal/metaball-fitting/compareMetaballs";
import * as reconstructMetaballsModule from "../internal/metaball-fitting/reconstructMetaballs";

/**
 * Compiles coefficient charts and reconstructs saved recovery records.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryReconstruction {
  /**
   * Replay version-one JSON in metres. Spacing and budgets apply per part.
   * Cancellation is polled before each extraction. Saved partial coverage
   * and cancellation remain visible alongside new extraction diagnostics.
   * Each field is extracted once, so nothing is kept for a later extraction.
   */
  export function reconstructMetaballs(
    json: string,
    options: Omit<AutoMovieGeometryMetaball.IOptions, "retain"> & Pick<IAutoMovieRecoveryOptions, "cancelled">,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryMetaball.IReplay> {
    return reconstructMetaballsModule.reconstructMetaballs(json, options);
  }

  /**
   * Measure registered face and edge samples in both directions by ID.
   *
   * An empty `source.components` or `replay.artifact.parts` yields `refused`.
   * With valid, nonempty lists, a missing saved component or field yields
   * `partial` even when both meshes remain available for measurement.
   * The maximum in millimetres is sampled, without a continuous bound.
   */
  export function compareMetaballs(
    source: IAutoMovieRecoveryMetaball.ISource,
    replay: IAutoMovieRecoveryMetaball.IReplay,
    toleranceMm: number,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryMetaball.IComparison[]> {
    return compareMetaballsModule.compareMetaballs(source, replay, toleranceMm);
  }

  /**
   * Binds an analytic extension to its original saved artifacts.
   *
   * Supply the verified input hashes. Replacement curves use millimetres. Hash,
   * identity or ownership conflicts throw before publication.
   */
  export function applyAnalyticPublication(
    bundle: IAutoMovieRecoveryTensorFamiliesInput,
    publication: IAutoMovieRecoveryAnalyticPublication,
    hashes: IAutoMovieRecoveryInputHashes,
  ): IAutoMovieRecoveryTensorFamiliesInput {
    return applyRecoveryAnalyticPublication(bundle, publication, hashes);
  }

  /**
   * Assembles named native Coons charts under explicit budgets.
   *
   * A complete cubic owns each boundary and endpoint names retain their saved
   * values. Conflicting incidences remain local diagnostics.
   */
  export function assembleFieldComplex(
    input: IAutoMovieRecoveryFieldComplexInput,
    policy: IAutoMovieRecoveryFieldComplexPolicy,
  ): IAutoMovieRecoveryFieldComplex {
    return assembleRecoveryFieldComplex(input, policy);
  }

  /**
   * Compiles a saved bicubic atlas into recipe and metre geometry.
   *
   * The recipe retains coefficient authority. The generated model contains a
   * mesh if triangles were emitted. Completeness and approximation qualify
   * independently.
   */
  export function compileAtlas(
    geometry: IAutoMovieBicubicAtlasGeometry,
  ): IAutoMovieResult<
    IAutoMovieRecoveryAtlasCompilation,
    IAutoMovieGeometryError,
    | IAutoMovieRecoveryAtlasCompilation
    | Pick<IAutoMovieRecoveryAtlasCompilation, "recipeModel">
  > {
    return compileRecoveryAtlas(geometry);
  }

  /**
   * Compiles four oriented millimetre cubic sides into a normalized Coons
   * domain.
   *
   * Corner coefficients must match exactly and native parents must remain
   * unchanged. An incomplete result reports the required patch count.
   */
  export function compileEventDomain(
    input: IAutoMovieRecoveryEventChartInput,
    policy: IAutoMovieRecoveryEventCompilationPolicy,
  ):
    | IAutoMovieRecoveryChartPatchBudgetFailure
    | IAutoMovieRecoveryEventDomainCompilation {
    return compileRecoveryEventDomain(input, policy);
  }

  /**
   * Compiles one named chart while retaining native boundary owners and
   * intervals.
   *
   * The tensor partition is local to this chart, including an incomplete
   * compile.
   */
  export function compileNativeNamedChart(
    input: IAutoMovieRecoveryEventChartInput,
    policy: IAutoMovieRecoveryEventCompilationPolicy,
  ):
    | IAutoMovieRecoveryChartPatchBudgetFailure
    | IAutoMovieRecoveryNativeChartCompilation {
    return compileRecoveryNativeNamedChart(input, policy);
  }

  /**
   * Binds two named millimetre paths to a shared periodic seam.
   *
   * Incompatible paths or endpoint authority throw.
   */
  export function prepareAnnularChart(
    bottom: IAutoMovieRecoveryEventCurveArc,
    top: IAutoMovieRecoveryEventCurveArc,
    id: string,
  ): IAutoMovieRecoveryAnnularChart {
    return prepareRecoveryAnnularCompilation(bottom, top, id);
  }

  /**
   * Realizes named analytic domains from saved curves and continuation.
   *
   * Keeps finite results and records partial-atlas omissions. Invalid or
   * repeated claims preserve the original operator for that domain.
   */
  export function realizeAnalyticDomains(
    bundle: IAutoMovieRecoveryAnalyticRealizationInput,
    graph?: IAutoMovieRecoveryOpenContinuation | undefined,
  ): IAutoMovieRecoveryAnalyticRealization {
    return realizeRecoveryAnalyticDomains(bundle, graph);
  }

  /**
   * Realizes ordinary curve families as Engine tensors.
   *
   * Converts controls and endpoint values together from millimetres to metres.
   * Conflicting ownership remains explicit.
   */
  export function realizeTensorFamilies(
    bundle: IAutoMovieRecoveryTensorFamiliesInput,
  ): IAutoMovieRecoveryTensorRealization {
    return realizeRecoveryTensorFamilies(bundle);
  }

  /**
   * Reconstructs a saved cubic bundle with its declared operator.
   *
   * Hermite conversion uses saved phase widths. Unsupported coverage yields
   * `partial` . Admission, callback and cancellation failures return
   * diagnostics without a model.
   */
  export function reconstructModel(
    input: IAutoMovieReconstructRecovery.IModelInput,
    options: IAutoMovieRecoveryOptions = undefined!,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryReconstructedModel> {
    return reconstructRecoveryModel(input, options);
  }

  /**
   * Maps declared domains to actual results in original group order.
   *
   * Contour primitive ranges match unique exact saved scalar brackets.
   * Unobserved or ambiguous ownership stays unknown.
   */
  export function describeDomains(
    input: IAutoMovieRecoveryTensorFamiliesInput,
    result: IAutoMovieRecoveryReconstruction,
  ): IAutoMovieRecoveryDomainLedger {
    return describeRecoveryDomains(input, result);
  }

  /**
   * Matches each named domain to one actual report with the same name.
   *
   * A missing or repeated report leaves admission and generation unknown.
   */
  export function describeNamedDomains(
    input: IAutoMovieRecoveryTensorFamiliesInput,
    result: IAutoMovieRecoveryReconstruction,
  ): IAutoMovieRecoveryNamedDomainsDescription.IResult {
    return describeRecoveryNamedDomains(input, result);
  }
  /**
   * Realizes ordinary tensors and remaining curve-only domains from a saved
   * bundle.
   *
   * Keeps saved inputs immutable and assigns admitted tensors to their tensor
   * owner. Receipts distinguish tolerance deficits from unsupported incidence.
   */
  export function reconstructRecovery(
    bundle: IAutoMovieRecoveryTensorFamiliesInput,
    options: IAutoMovieReconstructRecovery.IOptions = undefined!,
  ): IAutoMovieRecoveryReconstruction {
    return reconstructRecoveryModule.reconstructRecovery(bundle, options);
  }
}
