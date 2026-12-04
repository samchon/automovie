import type {
  IAutoMovieBicubicAtlasGeometry,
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
  IAutoMovieRecoveryNamedDomainsDescription,
  IAutoMovieRecoveryNativeChartCompilation,
  IAutoMovieRecoveryOpenContinuation,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryReconstructedModel,
  IAutoMovieRecoveryReconstruction,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoveryTensorFamiliesInput,
  IAutoMovieRecoveryTensorRealization,
} from "@automovie/interface";
import {
  applyRecoveryAnalyticPublication,
} from "../internal/artifact-reconstruction/applyRecoveryAnalyticPublication";
import {
  describeRecoveryDomains,
} from "../internal/artifact-reconstruction/describeRecoveryDomains";
import {
  describeRecoveryNamedDomains,
} from "../internal/artifact-reconstruction/describeRecoveryNamedDomains";
import {
  reconstructRecovery as reconstructRecoveryImplementation,
} from "../internal/artifact-reconstruction/reconstructRecovery";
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

/**
 * Public operations for compiling coefficient charts and reconstructing saved
 * recovery records. Inputs and results use the canonical interface contracts;
 * the namespace is an API container and is not itself callable.
 */
export namespace AutoMovieRecoveryReconstruction {
  /**
   * Bind an analytic coefficient extension to its original saved curve and
   * continuation artifacts. Supply the hashes already established by the
   * caller's byte verification. Replacement curves use millimetres. A hash,
   * identity or ownership conflict throws before publishing a replacement set.
   */
  export function applyAnalyticPublication(
    bundle: IAutoMovieRecoveryTensorFamiliesInput,
    publication: IAutoMovieRecoveryAnalyticPublication,
    hashes: IAutoMovieRecoveryInputHashes,
  ): IAutoMovieRecoveryTensorFamiliesInput {
    return applyRecoveryAnalyticPublication(bundle, publication, hashes);
  }

  /**
   * Assemble named native Coons charts into connected coefficient components. A
   * complete native cubic owns each boundary identity, while its endpoint names
   * own their original values. Conflicting incidents remain local diagnostics.
   * Supply explicit assembly budgets.
   */
  export function assembleFieldComplex(
    input: IAutoMovieRecoveryFieldComplexInput,
    policy: IAutoMovieRecoveryFieldComplexPolicy,
  ): IAutoMovieRecoveryFieldComplex {
    return assembleRecoveryFieldComplex(input, policy);
  }

  /**
   * Compiles a saved bicubic atlas into recipe and generated metre geometry.
   *
   * The recipe model retains the supplied coefficient authority. The generated
   * model contains the Engine mesh when triangles were emitted. Its receipt
   * transfers the native counts, primitive ranges, completeness and
   * approximation qualification. Those two flags describe separate outcomes.
   */
  export function compileAtlas(
    geometry: IAutoMovieBicubicAtlasGeometry,
  ): IAutoMovieRecoveryAtlasCompilation {
    return compileRecoveryAtlas(geometry);
  }

  /**
   * Compile four named oriented cubic sides into a normalized bicubic Coons
   * domain. Coordinates use millimetres. Require exact matching corner
   * coefficients and unchanged native parents. Insufficient patch capacity
   * returns an incomplete result with required count.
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
   * Compile one named chart while retaining its complete native boundary owners
   * and the oriented intervals used by each patch. The tensor partition belongs
   * to this chart. An incomplete local compile remains incomplete.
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
   * Bind two named closed paths to one shared periodic seam. Keep the full
   * three-dimensional millimetre paths and the explicit seam identity.
   * Incompatible path or endpoint authority throws.
   */
  export function prepareAnnularChart(
    bottom: IAutoMovieRecoveryEventCurveArc,
    top: IAutoMovieRecoveryEventCurveArc,
    id: string,
  ): IAutoMovieRecoveryAnnularChart {
    return prepareRecoveryAnnularCompilation(bottom, top, id);
  }

  /**
   * Realize admitted named analytic domains from saved curve coefficients and a
   * continuation graph. Preserve each finite result, including a partial atlas
   * with explicit omissions. If a claim is invalid or repeated, leave that
   * domain with its original saved operator.
   */
  export function realizeAnalyticDomains(
    bundle: IAutoMovieRecoveryAnalyticRealizationInput,
    graph?: IAutoMovieRecoveryOpenContinuation | undefined,
  ): IAutoMovieRecoveryAnalyticRealization {
    return realizeRecoveryAnalyticDomains(bundle, graph);
  }

  /**
   * Realize declared ordinary curve families as Engine analytic tensors. Source
   * coefficients and endpoint ownership are in millimetres. Convert generated
   * controls and endpoint values together to metres. Incompatible or
   * conflicting ownership remains explicit.
   */
  export function realizeTensorFamilies(
    bundle: IAutoMovieRecoveryTensorFamiliesInput,
  ): IAutoMovieRecoveryTensorRealization {
    return realizeRecoveryTensorFamilies(bundle);
  }

  /**
   * Reconstruct a saved cubic bundle using the declared legacy reconstruction
   * operator. Hermite curves use their saved phase widths when converted to
   * Bernstein. Unsupported coverage produces `partial`; input refusal, callback
   * failure and cooperative cancellation publish diagnostics without a
   * generated model.
   */
  export function reconstructModel(
    input: IAutoMovieReconstructRecovery.IModelInput,
    options: IAutoMovieRecoveryOptions = undefined!,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryReconstructedModel> {
    return reconstructRecoveryModel(input, options);
  }

  /**
   * Describe how declared domain identities map to the actual reconstruction
   * result. Preserve the original group ordering. Match legacy ranges only
   * through unique exact saved scalar brackets. Unobserved or ambiguous
   * ownership remains unknown.
   */
  export function describeDomains(
    input: IAutoMovieRecoveryTensorFamiliesInput,
    result: IAutoMovieRecoveryReconstruction,
  ): IAutoMovieRecoveryDomainLedger {
    return describeRecoveryDomains(input, result);
  }

  /**
   * Map planned named domains to unique actual reports with the same name. A
   * missing or repeated name leaves admission and generation unknown. Keep all
   * original reports and geometry in the reconstruction result.
   */
  export function describeNamedDomains(
    input: IAutoMovieRecoveryTensorFamiliesInput,
    result: IAutoMovieRecoveryReconstruction,
  ): IAutoMovieRecoveryNamedDomainsDescription.IResult {
    return describeRecoveryNamedDomains(input, result);
  }
  /**
   * Generate ordinary tensor families and remaining curve-only event or legacy
   * domains from a saved bundle. Keep saved inputs immutable. An admitted
   * tensor group is emitted by its tensor owner. Tolerance deficits and
   * unsupported incidence remain distinguished in the returned work and
   * coverage receipts.
   */
  export function reconstructRecovery(
    bundle: IAutoMovieRecoveryTensorFamiliesInput,
    options: IAutoMovieReconstructRecovery.IOptions = undefined!,
  ): IAutoMovieRecoveryReconstruction {
    return reconstructRecoveryImplementation(bundle, options);
  }
}
