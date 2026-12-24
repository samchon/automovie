import type {
  AutoMovieRecoveryBudgetCallback,
  AutoMovieRecoveryCurveData,
  AutoMovieRecoveryCurveFormat,
  IAutoMoviePolylineFit,
  IAutoMoviePolylineFitInput,
  IAutoMovieRecoveryCameraBudget,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraPolicy,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryCameraSetObservation,
  IAutoMovieRecoveryCameraView,
  IAutoMovieRecoveryDefaultObservationOptions,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeatureExtractor,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryImageInput,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryMetaball,
  IAutoMovieRecoveryObservationOptions,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryPreparedInput,
  IAutoMovieRecoveryRegisteredInput,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoverySections,
  IAutoMovieRecoverySectionsInput,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieRecoveryTrackPair,
  IAutoMovieResult,
} from "@automovie/interface";

import { estimateRecoveryCameraMap } from "../internal/camera-estimation/estimateRecoveryCameraMap";
import { estimateRecoveryCameraPair } from "../internal/camera-estimation/estimateRecoveryCameraPair";
import { estimateRecoveryCameraScene } from "../internal/camera-estimation/estimateRecoveryCameraScene";
import { observeRecoveryCameraSet } from "../internal/camera-estimation/observeRecoveryCameraSet";
import { extractRecoveryImageFeatures } from "../internal/image-descriptors/extractRecoveryImageFeatures";
import { linkRecoveryCameraTracks } from "../internal/image-descriptors/linkRecoveryCameraTracks";
import { observeRecoveryImages } from "../internal/image-observations/observeRecoveryImages";
import { observeRecovery } from "../internal/mesh-observations/observeRecovery";
import { observeRecoverySections } from "../internal/mesh-observations/observeRecoverySections";
import { prepareRecoveryMeshInput } from "../internal/mesh-observations/prepareRecoveryMeshInput";
import { observeMetaballs as fitMetaballs } from "../internal/metaball-fitting/observeMetaballs";
import { registerMetaballMesh } from "../internal/metaball-fitting/registerMetaballMesh";
import { observeRecoveryPolyline } from "../internal/polyline-fitting/observeRecoveryPolyline";

/** Observes calibrated images, registered meshes and contours. */
export namespace AutoMovieRecoveryObservation {
  /**
   * Fit independent closed components from registered millimetre triples.
   *
   * Cancellation is polled per component and local step. A usable partial
   * artifact names unresolved IDs. Check both surfaces after extraction.
   */
  export function observeMetaballs(
    source: IAutoMovieRecoveryMetaball.ISource,
    policy: IAutoMovieRecoveryMetaball.IPolicy,
    options: Pick<IAutoMovieRecoveryOptions, "cancelled"> = {},
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryMetaball> {
    return fitMetaballs(source, policy, options);
  }

  /**
   * Copy an indexed replay surface into registered millimetre triples.
   * Use outward orientation and recompute incidence with observeMesh.
   * Throws if the extraction supplied no indexed surface.
   */
  export function metaballComponent(
    surface: IAutoMovieRecoveryMetaball.ISurface,
  ): IAutoMovieRecoveryMetaball.IComponent {
    return registerMetaballMesh(surface);
  }

  /**
   * Observes the features of one admitted RGB8 picture by the scale-invariant
   * feature transform: places, sizes, orientations and descriptions that turn
   * and grow with the subject.
   *
   * Positions use the picture's own pixels with integers at pixel centres. Too
   * many candidates report the exceeded limit. The population can be smaller
   * than the selected number, because a place without any slope of grey has no
   * description. {@link estimateCameraPair}, {@link estimateCameraMap} and
   * {@link estimateCameraScene} accept another extractor in its place.
   */
  export function extractImageFeatures(
    view: IAutoMovieRecoveryCameraPairInput["views"][number],
    policy: IAutoMovieRecoveryCameraPairInput["policy"],
    budget: IAutoMovieRecoveryCameraPairInput["budget"],
  ): IAutoMovieResult<
    IAutoMovieRecoveryImageFeaturesExtraction.IResult,
    IAutoMovieRecoveryError.ICameraBudget,
    null
  > {
    return extractRecoveryImageFeatures(view, policy, budget);
  }

  /**
   * Link reciprocal appearance matches into tracks in source view order. Supply
   * precomputed feature populations and paired view matches from the same
   * admitted set. A component with two observations from one view is a
   * conflict. The returned tracks keep original view and feature indices.
   * A budget failure identifies the first exceeded observation or track ceiling.
   */
  export function linkCameraTracks(
    features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
    pairs: readonly IAutoMovieRecoveryTrackPair[],
    budget: IAutoMovieRecoveryCameraMapBudget,
  ): IAutoMovieResult<
    IAutoMovieRecoveryTrackLinkage,
    IAutoMovieRecoveryError.ICameraBudget,
    null
  > {
    return linkRecoveryCameraTracks(features, pairs, budget);
  }

  /**
   * Extract features from every admitted resident RGB8 view and match every
   * view pair in both directions. A direction with fewer than two targets needs
   * no descriptor comparisons. Check the total directed work before matching.
   * A stopped checkpoint retains completed views and pairs, with actual
   * comparison work. A thrown checkpoint aborts the call. All views use one
   * `extractor`, the scale-invariant feature transform unless another is given.
   */
  export function observeCameraSet(
    views: readonly IAutoMovieRecoveryCameraView[],
    policy: IAutoMovieRecoveryCameraPolicy,
    budget: IAutoMovieRecoveryCameraBudget,
    maximumComparisons: number,
    checkpoint: AutoMovieRecoveryBudgetCallback.Progress,
    extractor: IAutoMovieRecoveryImageFeatureExtractor = undefined!,
  ): IAutoMovieResult<
    IAutoMovieRecoveryCameraSetObservation,
    IAutoMovieRecoveryError,
    IAutoMovieRecoveryCameraSetObservation | null
  > {
    return observeRecoveryCameraSet(
      views,
      policy,
      budget,
      maximumComparisons,
      checkpoint,
      extractor,
    );
  }

  /**
   * Observes two or more fixed calibrated RGB8 views without limits on the whole
   * run.
   *
   * Works and answers as {@link estimateCameraScene}; only the limits on
   * attempts, trials, points, fits and linear work across the run are absent.
   */
  export function estimateCameraMap(
    input: IAutoMovieRecoveryCameraMapInput,
    options: Pick<IAutoMovieRecoveryOptions, "cancelled" | "onProgress" | "extractor"> = undefined!,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraSceneEstimate> {
    return estimateRecoveryCameraMap(input, options);
  }

  /**
   * Qualifies the relative pose of the first two usable corrected RGB8 views of
   * a fixed scene, and names every other view.
   *
   * Keep pixels unchanged until return. A completed `partial` result carries a
   * unit-baseline pose or refusal reasons. Cancellation retains any completed
   * pair observation.
   */
  export function estimateCameraPair(
    input: IAutoMovieRecoveryCameraPairInput,
    options: Pick<IAutoMovieRecoveryOptions, "cancelled" | "onProgress" | "extractor"> = undefined!,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraPairEstimate> {
    return estimateRecoveryCameraPair(input, options);
  }

  /**
   * Observes sparse components from two or more calibrated RGB8 views of a fixed
   * scene.
   *
   * Keep pixels unchanged until return. The result does not depend on the order
   * of the views. The pair that fixes its points best sets the frame, and
   * `seedViews` names it; the input can name another. Inspect registered views,
   * null poses, the stop reason and `others` for coverage in a `partial`
   * result. Cancellation retains a completed scene checkpoint when one exists.
   */
  export function estimateCameraScene(
    input: IAutoMovieRecoveryCameraSceneInput,
    options: Pick<IAutoMovieRecoveryOptions, "cancelled" | "onProgress" | "extractor"> = undefined!,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraSceneEstimate> {
    return estimateRecoveryCameraScene(input, options);
  }

  /**
   * Observes cubic sections and incidence in a registered mesh.
   *
   * Keep evaluated source geometry in millimetres unchanged until return.
   * Bernstein is the default. Hermite preserves physical span widths and
   * records endpoint derivatives. Local omissions yield `partial` .
   * Cancellation or observer failure returns diagnostics without coefficients.
   */
  export function observeMesh<Format extends AutoMovieRecoveryCurveFormat>(
    input: IAutoMovieRecoveryInput,
    options: IAutoMovieRecoveryObservationOptions<Format>,
  ): IAutoMovieRecoveryResult<
    AutoMovieRecoveryCurveData<IAutoMovieRecoveryMeshSections, Format>
  >;
  /**
   * Observe a registered mesh and return Bernstein coefficients. Omit options
   * to use the observation policy supplied with the mesh.
   */
  export function observeMesh(
    input: IAutoMovieRecoveryInput,
    options?: IAutoMovieRecoveryDefaultObservationOptions,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryMeshSections>;
  /**
   * Observe a registered mesh with a cubic basis selected at runtime. The
   * result can carry either admitted coefficient format.
   */
  export function observeMesh(
    input: IAutoMovieRecoveryInput,
    options: IAutoMovieRecoveryOptions,
  ): IAutoMovieRecoveryResult<
    AutoMovieRecoveryCurveData<
      IAutoMovieRecoveryMeshSections,
      AutoMovieRecoveryCurveFormat
    >
  >;
  /**
   * Observe a registered mesh and delegate basis conversion to the section
   * operation.
   */
  export function observeMesh(
    input: IAutoMovieRecoveryInput,
    options: IAutoMovieRecoveryOptions = undefined!,
  ): IAutoMovieRecoveryResult<unknown> {
    return observeRecovery(input, options);
  }

  /**
   * Measures silhouettes from calibrated RGB8 views of one fixed object.
   *
   * Provide a metric frame and unique views. A missing or repeated name gets a
   * stand-in, which a finding names. A pixel is foreground when any
   * channel differs from the background by at least the threshold. The result
   * uses millimetres. Its outlines have any number of parts and holes, and are
   * open where the picture cuts the subject. Its rows give the outer extent of
   * each pixel row. A view without an edge or past a budget is left out with a
   * finding, and the others are measured.
   * Cancellation is cooperative.
   */
  export function observeImages(
    input: IAutoMovieRecoveryImageInput,
    options: IAutoMovieRecoveryOptions = undefined!,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryImageObservation> {
    return observeRecoveryImages(input, options);
  }

  /**
   * Fit one named, ordered millimetre polyline using its declared corners and
   * closure. Choose Bernstein or Hermite in the required options. Returns
   * `partial` with an admitted fit when sampled tolerance remains unresolved.
   * An empty name refuses; invalid fit inputs and callback exceptions fail.
   * Cancellation is checked before fitting and publication.
   */
  export function observePolyline<
    Format extends AutoMovieRecoveryCurveFormat,
  >(
    input: IAutoMoviePolylineFitInput,
    options: Pick<
      IAutoMovieRecoveryObservationOptions<Format>,
      "curveFormat" | "cancelled" | "onProgress"
    >,
  ): IAutoMovieRecoveryResult<
    AutoMovieRecoveryCurveData<IAutoMoviePolylineFit, Format>
  > {
    return observeRecoveryPolyline<Format>(input, options);
  }

  /**
   * Cuts registered millimetre triangles at distinct physical planes.
   *
   * Keeps requested order and appends explicit probe cuts. Open contacts, local
   * failures or unsupported terminal or slab evidence make the result `partial`
   * . Admission, execution and cancellation failures return diagnostics without
   * sections.
   */
  export function observeSections<
    Format extends AutoMovieRecoveryCurveFormat,
  >(
    input: IAutoMovieRecoverySectionsInput,
    options: Pick<
      IAutoMovieRecoveryObservationOptions<Format>,
      | "curveFormat"
      | "cancelled"
      | "onProgress"
      | "onSourceLineage"
      | "onSourceSlab"
    >,
  ): IAutoMovieRecoveryResult<
    AutoMovieRecoveryCurveData<IAutoMovieRecoverySections, Format>
  > {
    return observeRecoverySections<Format>(input, options);
  }

  /**
   * Borrow an already evaluated triangle mesh with its declared applied
   * registration and observation policy. The complete result refers to the
   * supplied input and geometry arrays. Load, transform and verify the asset
   * before calling.
   */
  export function prepareInput(
    input: IAutoMovieRecoveryRegisteredInput,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryPreparedInput> {
    return prepareRecoveryMeshInput(input);
  }
}
