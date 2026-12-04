import type {
  AutoMovieDiagnosticNumber,
  AutoMovieRecoveryCurveData,
  AutoMovieRecoveryCurveFormat,
  AutoMovieVector3Tuple,
  IAutoMovieAffineBoxBound,
  IAutoMoviePolylineFit,
  IAutoMoviePolylineFitInput,
  IAutoMovieRecoveryAnnularChartPreparation,
  IAutoMovieRecoveryAtlasObservation,
  IAutoMovieRecoveryAtlasObservationChart,
  IAutoMovieRecoveryAtlasObservationCreases,
  IAutoMovieRecoveryAtlasObservationFeatures,
  IAutoMovieRecoveryAtlasObservationInput,
  IAutoMovieRecoveryAtlasObservationPublish,
  IAutoMovieRecoveryAtlasObservationSource,
  IAutoMovieRecoveryCameraBudget,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapEstimate,
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraPolicy,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryCameraSetObservation,
  IAutoMovieRecoveryCameraView,
  IAutoMovieRecoveryChartAreaObservations,
  IAutoMovieRecoveryChartAssembly,
  IAutoMovieRecoveryChartBatch,
  IAutoMovieRecoveryChartBoundary,
  IAutoMovieRecoveryChartBoundaryNetwork,
  IAutoMovieRecoveryChartBoundaryNetworkRegistry,
  IAutoMovieRecoveryChartBoxSolve,
  IAutoMovieRecoveryChartCollar,
  IAutoMovieRecoveryChartControlRelations,
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartFitPrepare,
  IAutoMovieRecoveryChartFitRows,
  IAutoMovieRecoveryChartFitSolve,
  IAutoMovieRecoveryChartFitSystem,
  IAutoMovieRecoveryChartLeafAssembly,
  IAutoMovieRecoveryChartLeafControls,
  IAutoMovieRecoveryChartLeafFit,
  IAutoMovieRecoveryChartPhysicalJet,
  IAutoMovieRecoveryChartRefinementClosure,
  IAutoMovieRecoveryContourResume,
  IAutoMovieRecoveryContourResumeInput,
  IAutoMovieRecoveryDefaultObservationOptions,
  IAutoMovieRecoveryDiskChart,
  IAutoMovieRecoveryEventRegion,
  IAutoMovieRecoveryEventRegionCells,
  IAutoMovieRecoveryEventRegionSource,
  IAutoMovieRecoveryEventRegionTopology,
  IAutoMovieRecoveryFeatureChartCuts,
  IAutoMovieRecoveryFeatureChartCutsSeams,
  IAutoMovieRecoveryFeatureChartCutsSubdivide,
  IAutoMovieRecoveryFeatureChartPreparation,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryImageInput,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryIndexedCrease,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryMultiBoundaryChart,
  IAutoMovieRecoveryObservationChart,
  IAutoMovieRecoveryObservationChartSeed,
  IAutoMovieRecoveryObservationOptions,
  IAutoMovieRecoveryObservationTransport,
  IAutoMovieRecoveryObservedMeshTopology,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryPreparedInput,
  IAutoMovieRecoveryRegisteredInput,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoverySections,
  IAutoMovieRecoverySectionsInput,
  IAutoMovieRecoverySlabs,
  IAutoMovieRecoverySlabsInput,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieRecoveryTrackPair,
} from "@automovie/interface";
import {
  computeRecoveryAtlasObservationNormals,
} from "../internal/atlas-observations/computeRecoveryAtlasObservationNormals";
import {
  observeRecoveryAtlas,
} from "../internal/atlas-observations/observeRecoveryAtlas";
import {
  observeRecoveryAtlasChart,
} from "../internal/atlas-observations/observeRecoveryAtlasChart";
import {
  observeRecoveryAtlasCreases,
} from "../internal/atlas-observations/observeRecoveryAtlasCreases";
import {
  observeRecoveryAtlasFeatures,
} from "../internal/atlas-observations/observeRecoveryAtlasFeatures";
import {
  prepareRecoveryAtlasObservationSource,
} from "../internal/atlas-observations/prepareRecoveryAtlasObservationSource";
import {
  publishRecoveryAtlasObservation,
} from "../internal/atlas-observations/publishRecoveryAtlasObservation";
import {
  estimateRecoveryCameraMap,
} from "../internal/camera-estimation/estimateRecoveryCameraMap";
import {
  estimateRecoveryCameraPair,
} from "../internal/camera-estimation/estimateRecoveryCameraPair";
import {
  estimateRecoveryCameraScene,
} from "../internal/camera-estimation/estimateRecoveryCameraScene";
import {
  observeRecoveryCameraSet,
} from "../internal/camera-estimation/observeRecoveryCameraSet";
import {
  augmentRecoveryChartBoundaryNetwork,
} from "../internal/chart-boundaries/augmentRecoveryChartBoundaryNetwork";
import {
  bindRecoveryChartBoundaryNetwork,
} from "../internal/chart-boundaries/bindRecoveryChartBoundaryNetwork";
import {
  createRecoveryChartBoundary,
} from "../internal/chart-boundaries/createRecoveryChartBoundary";
import {
  createRecoveryChartBoundaryNetworkRegistry,
} from "../internal/chart-boundaries/createRecoveryChartBoundaryNetworkRegistry";
import {
  reconcileRecoveryChartBoundaryNetwork,
} from "../internal/chart-boundaries/reconcileRecoveryChartBoundaryNetwork";
import {
  computeReachableRecoveryChartBox,
} from "../internal/chart-constraints/computeReachableRecoveryChartBox";
import {
  relateRecoveryChartControls,
} from "../internal/chart-constraints/relateRecoveryChartControls";
import {
  solveRecoveryChartBox,
} from "../internal/chart-constraints/solveRecoveryChartBox";
import { assembleRecoveryChart as assembleRecoveryChartImplementation } from "../internal/chart-fitting/assembleRecoveryChart";
import {
  assembleRecoveryChartBatch,
} from "../internal/chart-fitting/assembleRecoveryChartBatch";
import {
  assembleRecoveryChartLeaf,
} from "../internal/chart-fitting/assembleRecoveryChartLeaf";
import {
  closeRecoveryChartRefinement,
} from "../internal/chart-fitting/closeRecoveryChartRefinement";
import {
  collectRecoveryChartAreaObservations,
} from "../internal/chart-fitting/collectRecoveryChartAreaObservations";
import {
  createRecoveryChartFitReport,
} from "../internal/chart-fitting/createRecoveryChartFitReport";
import {
  createRecoveryChartFitSystem,
} from "../internal/chart-fitting/createRecoveryChartFitSystem";
import {
  createRecoveryChartLeafControls,
} from "../internal/chart-fitting/createRecoveryChartLeafControls";
import {
  createRecoveryChartPhysicalJet,
} from "../internal/chart-fitting/createRecoveryChartPhysicalJet";
import { fitRecoveryChartLeaf } from "../internal/chart-fitting/fitRecoveryChartLeaf";
import {
  prepareRecoveryChartCollar,
} from "../internal/chart-fitting/prepareRecoveryChartCollar";
import {
  prepareRecoveryChartFit,
} from "../internal/chart-fitting/prepareRecoveryChartFit";
import { solveRecoveryChartFit } from "../internal/chart-fitting/solveRecoveryChartFit";
import {
  streamRecoveryChartFitRows,
} from "../internal/chart-fitting/streamRecoveryChartFitRows";
import {
  analyzeRecoveryMultiBoundaryChart,
} from "../internal/chart-topology/analyzeRecoveryMultiBoundaryChart";
import {
  createRecoveryFeatureChartCuts,
} from "../internal/chart-topology/createRecoveryFeatureChartCuts";
import {
  extractRecoveryFeatureChartSeams,
} from "../internal/chart-topology/extractRecoveryFeatureChartSeams";
import {
  inspectRecoveryFeatureChartTopology,
} from "../internal/chart-topology/inspectRecoveryFeatureChartTopology";
import {
  prepareRecoveryAnnularChart,
} from "../internal/chart-topology/prepareRecoveryAnnularChart";
import {
  prepareRecoveryDiskChart,
} from "../internal/chart-topology/prepareRecoveryDiskChart";
import {
  prepareRecoveryFeatureChart,
} from "../internal/chart-topology/prepareRecoveryFeatureChart";
import {
  subdivideRecoveryFeatureChartCuts,
} from "../internal/chart-topology/subdivideRecoveryFeatureChartCuts";
import {
  transportRecoveryChart,
} from "../internal/chart-topology/transportRecoveryChart";
import {
  encodeRecoveryDiagnosticNumber,
} from "../internal/diagnostics/encodeRecoveryDiagnosticNumber";
import {
  createRecoveryEventRegion,
} from "../internal/event-regions/createRecoveryEventRegion";
import {
  createRecoveryEventRegionCells,
} from "../internal/event-regions/createRecoveryEventRegionCells";
import {
  createRecoveryEventRegionPorts,
} from "../internal/event-regions/createRecoveryEventRegionPorts";
import {
  createRecoveryEventRegionSource,
} from "../internal/event-regions/createRecoveryEventRegionSource";
import {
  createRecoveryEventRegionTopology,
} from "../internal/event-regions/createRecoveryEventRegionTopology";
import {
  extractRecoveryImageFeatures,
} from "../internal/image-descriptors/extractRecoveryImageFeatures";
import {
  filterRecoveryImageGaussian,
} from "../internal/image-descriptors/filterRecoveryImageGaussian";
import {
  linkRecoveryCameraTracks,
} from "../internal/image-descriptors/linkRecoveryCameraTracks";
import {
  observeRecoveryImages,
} from "../internal/image-observations/observeRecoveryImages";
import {
  createRecoveryObservationPolicy,
} from "../internal/mesh-observations/createRecoveryObservationPolicy";
import { observeRecovery } from "../internal/mesh-observations/observeRecovery";
import {
  observeRecoverySections,
} from "../internal/mesh-observations/observeRecoverySections";
import { observeRecoverySlabs } from "../internal/mesh-observations/observeRecoverySlabs";
import {
  prepareRecoveryMeshInput,
} from "../internal/mesh-observations/prepareRecoveryMeshInput";
import {
  resumeRecoveryContours,
} from "../internal/mesh-observations/resumeRecoveryContours";
import {
  observeRecoveryPolyline,
} from "../internal/polyline-fitting/observeRecoveryPolyline";

/** Public camera, mesh, image and contour observation operations. */
export namespace AutoMovieRecoveryObservation {
  /**
   * Detect multiscale Harris features in one admitted resident RGB8 chart.
   * Positions use the original image's pixel-centre coordinates. Orientations
   * are in radians and descriptors are owned normalized 128-bin arrays.
   * Candidate overflow throws. The selected-feature limit is applied before
   * descriptor support checks, so the returned population can be smaller.
   */
  export function extractImageFeatures(
    view: IAutoMovieRecoveryCameraPairInput["views"][number],
    policy: IAutoMovieRecoveryCameraPairInput["policy"],
    budget: IAutoMovieRecoveryCameraPairInput["budget"],
  ): IAutoMovieRecoveryImageFeaturesExtraction.IResult {
    return extractRecoveryImageFeatures(view, policy, budget);
  }

  /**
   * Link reciprocal appearance matches into tracks in source view order. Supply
   * precomputed feature populations and paired view matches from the same
   * admitted set. A component with two observations from one view is a
   * conflict. The returned tracks keep original view and feature indices.
   * Exceeding the linked-observation or track ceiling throws.
   */
  export function linkCameraTracks(
    features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
    pairs: readonly IAutoMovieRecoveryTrackPair[],
    budget: IAutoMovieRecoveryCameraMapBudget,
  ): IAutoMovieRecoveryTrackLinkage {
    return linkRecoveryCameraTracks(features, pairs, budget);
  }

  /**
   * Extract features from every admitted resident RGB8 view and match every
   * view pair in both directions. A direction with fewer than two targets needs
   * no descriptor comparisons. Check the total directed work before matching.
   * The checkpoint reports completed views and pairs, and a thrown checkpoint
   * aborts the call.
   */
  export function observeCameraSet(
    views: readonly IAutoMovieRecoveryCameraView[],
    policy: IAutoMovieRecoveryCameraPolicy,
    budget: IAutoMovieRecoveryCameraBudget,
    maximumComparisons: number,
    checkpoint: (phase: string, completed: number, total: number) => void,
  ): IAutoMovieRecoveryCameraSetObservation {
    return observeRecoveryCameraSet(views, policy, budget, maximumComparisons, checkpoint);
  }
  /**
   * Observe three fixed RGB8 views under supplied corrected pinhole
   * calibration. Views zero and one form the seed for the third view. The
   * completed observation returns `partial` with an accepted sparse map, a
   * seed-only map or a refusal. Its coordinates use the first-view
   * unit-baseline gauge. Keep resident bytes unchanged until return. Admission,
   * callback failure and cooperative cancellation return diagnostics without a
   * map.
   */
  export function estimateCameraMap(
    input: IAutoMovieRecoveryCameraMapInput,
    options: Pick<IAutoMovieRecoveryOptions, "cancelled" | "onProgress"> = undefined!,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraMapEstimate> {
    return estimateRecoveryCameraMap(input, options);
  }

  /**
   * Observe two corrected RGB8 images of one fixed scene and qualify their
   * relative pose under the supplied calibration, policy and work limits.
   *
   * A completed observation returns `partial`. Its value carries either an
   * accepted unit-baseline pose or the reasons it was refused. Borrow the
   * resident pixel bytes unchanged until the call returns. Cancellation is
   * cooperative at progress checkpoints. Admission, cancellation and execution
   * failures return diagnostics without an observation.
   */
  export function estimateCameraPair(
    input: IAutoMovieRecoveryCameraPairInput,
    options: Pick<IAutoMovieRecoveryOptions, "cancelled" | "onProgress"> = undefined!,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraPairEstimate> {
    return estimateRecoveryCameraPair(input, options);
  }

  /**
   * Observe one sparse component from an admitted set of fixed RGB8 views with
   * supplied corrected pinhole charts. Views zero and one form the seed. A
   * completed observation returns `partial`; inspect `registeredViews`, null
   * poses and `stopReason` for its coverage. Coordinates use one unit seed
   * baseline. Keep resident bytes unchanged until return. Cancellation is
   * cooperative, and cancellation, admission refusal and callback failure
   * publish diagnostics without a value.
   */
  export function estimateCameraScene(
    input: IAutoMovieRecoveryCameraSceneInput,
    options: Pick<IAutoMovieRecoveryOptions, "cancelled" | "onProgress"> = undefined!,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraSceneEstimate> {
    return estimateRecoveryCameraScene(input, options);
  }

  /**
   * Observe a registered mesh as cubic sections, incidence and local
   * diagnostics. Omitted curve format uses Bernstein coefficients. Request
   * Hermite to retain the same physical span widths with endpoint derivatives.
   * Supply evaluated geometry in the registered millimetre frame and keep
   * source arrays unchanged until return. Local omissions produce `partial`.
   * Observer failure or cooperative cancellation transfers diagnostics without
   * coefficients.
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
   * Fit the selected registered source interval domain as private charts with
   * shared physical boundaries. A scalar window selects complete intersecting
   * intervals before the work prefix. Keep source geometry and selection
   * records unchanged throughout the call. The returned coefficients retain
   * source coverage, fitted-chart counts and local omissions. Invalid source
   * admission throws, and chart diagnostics qualify continuity or fit
   * separately.
   */
  export function observeAtlas(
    input: IAutoMovieRecoveryAtlasObservationInput,
    observe?: ((record: object) => void) | undefined,
  ): IAutoMovieRecoveryAtlasObservation {
    return observeRecoveryAtlas(input, observe);
  }

  /**
   * Measures ordered silhouette supports from resident calibrated RGB8 views.
   *
   * Supply one asserted fixed object, a named metric frame and unique view
   * identities. Each view needs its supplied finite horizontal camera and
   * exactly three bytes per pixel. A byte reference color and a threshold in
   * (0, 255] classify a pixel as foreground when any channel reaches the
   * threshold. Dimensions and all three budget counts are positive safe
   * integers.
   *
   * Complete observations own their rows in millimetres and camera data.
   * Clipped, holed or disconnected foreground, malformed admission, and
   * exhausted budgets return refusals with diagnostics. Cancellation is checked
   * before admission, between scans and before publication. A callback
   * exception returns failure. Measured support is conditional on supplied
   * calibration and segmentation.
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
   * Cut the requested distinct physical planes through registered millimetre
   * triangles. Results retain requested plane order, the normalized physical
   * frame and curves in the requested basis. Explicit terminal observations can
   * append probe cuts. Optional lineage and slab callbacks receive source
   * evidence. Open contacts, local failures and unsupported terminal or slab
   * evidence produce `partial`. Admission, execution and cancellation failures
   * publish diagnostics without sections.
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
   * Observe explicitly requested slabs between saved sections of one registered
   * millimetre source. Supply source and selection identities, a matching
   * physical frame and original section addresses. Saved publication
   * associations bind by exact raw cut ordinal and closure. Unqualified
   * coverage returns `partial`; invalid requests, observer failure or
   * cancellation publish diagnostics without slab results.
   */
  export function observeSlabs(
    input: IAutoMovieRecoverySlabsInput,
    options: Pick<
      IAutoMovieRecoveryOptions,
      "cancelled" | "onProgress" | "onSourceSlab"
    > = undefined!,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoverySlabs> {
    return observeRecoverySlabs(input, options);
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

  /**
   * Refit selected failed raw contours against their saved section addresses,
   * using the original registered millimetre source and explicitly selected
   * patch budgets. Choose the output basis for the new fits. The result
   * preserves external original-artifact references and gives new patch indices
   * only for successful targets. Check `partial` for failed targets or
   * unqualified patch tolerance. Invalid bindings, observer errors and
   * cancellation publish diagnostics without a patch.
   */
  export function resumeContours<
    Format extends AutoMovieRecoveryCurveFormat,
  >(
    input: IAutoMovieRecoveryContourResumeInput,
    options: Pick<
      IAutoMovieRecoveryObservationOptions<Format>,
      "curveFormat" | "cancelled" | "onProgress"
    >,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryContourResume<Format>> {
    return resumeRecoveryContours<Format>(input, options);
  }

  /**
   * Transport the phase of a closed observed contour through at least three
   * uniquely ordered persistent anchors. Supply finite millimetre points,
   * unitless periodic phase and the `ordinary-ordered` relation. Omitted
   * incoming phase uses normalized observed arclength. A conflict or unresolved
   * seam returns diagnostics and leaves the caller's path intact. Malformed
   * chart structure throws.
   */
  export function transportChart(
    previous: IAutoMovieRecoveryObservationChartSeed,
    current: IAutoMovieRecoveryObservationChart,
    relation: string,
  ): IAutoMovieRecoveryObservationTransport {
    return transportRecoveryChart(previous, current, relation);
  }

  /**
   * Prepare the scalar frame and interval index for an immutable registered
   * millimetre mesh. Omit interval order to use source order. A supplied scalar
   * window selects intersecting saved intervals. Invalid levels, sweep axis or
   * observation and realization budgets throw before chart work.
   */
  export function prepareAtlasObservationSource(
    input: IAutoMovieRecoveryAtlasObservationInput,
  ): IAutoMovieRecoveryAtlasObservationSource.IResult {
    return prepareRecoveryAtlasObservationSource(input);
  }

  /**
   * Measure original source-edge dihedrals for one admitted observed component.
   * Supply the original oriented face normals and a threshold in degrees.
   * Return each qualifying physical edge with its two original face IDs and
   * angle. The component diagnostic receives unresolved normal arithmetic.
   */
  export function observeAtlasCreases(
    context: IAutoMovieRecoveryAtlasObservationCreases.IContext,
  ): IAutoMovieRecoveryAtlasObservationCreases.IResult {
    return observeRecoveryAtlasCreases(context);
  }

  /**
   * Register crease-prepared chart pieces against an observed component.
   * Inventory-only mode records candidate counts and leaves fitting pending.
   * Otherwise append each supported piece to the pending chart batch. Preserve
   * the source faces and reasons for unsupported pieces.
   */
  export function observeAtlasFeatures(
    context: IAutoMovieRecoveryAtlasObservationFeatures.IContext,
  ): void {
    return observeRecoveryAtlasFeatures(context);
  }

  /**
   * Prepare the selected ordinary annulus, four-sided source chart or general
   * disk for a later common boundary-network pass. Keep registered millimetre
   * positions, observed boundary identities and triangle lineage available to
   * the batch. An invalid component fails preparation or records its reason for
   * publication.
   */
  export function observeAtlasChart(
    context: IAutoMovieRecoveryAtlasObservationChart.IContext,
  ): void {
    return observeRecoveryAtlasChart(context);
  }

  /**
   * Finish fitting a prepared selected atlas and publish owned coefficient
   * geometry together with coverage and local diagnostics. Pass the atlas
   * computation's pending chart owners and append destinations. The routine
   * transfers fitted charts and records unsupported components before
   * requesting realization.
   */
  export function publishAtlasObservation(
    context: IAutoMovieRecoveryAtlasObservationPublish.IContext,
  ): IAutoMovieRecoveryAtlasObservation {
    return publishRecoveryAtlasObservation(context);
  }

  /**
   * Reconcile chart sides over declared physical keys and base-edge cut
   * fractions. Return copied chart observations with fitted maximal-arc
   * authority and measured displacement in millimetres. Ambiguous ancestry,
   * collapsed incidence and unrepresentable phase throw. Missing banks remain
   * diagnostic.
   */
  export function reconcileChartBoundaryNetwork(
    input: IAutoMovieRecoveryChartBoundaryNetwork.IInput,
  ): IAutoMovieRecoveryChartBoundaryNetwork.IResult {
    return reconcileRecoveryChartBoundaryNetwork(input);
  }

  /**
   * Cut one admitted genus-zero annular mesh into a private four-sided disk
   * along existing source edges. Supply two disjoint oriented boundary cycles
   * and their endpoint identities in the millimetre chart. Return the resulting
   * bottom and top cycles and duplicated left and right seam. Invalid
   * incidence, collapsed edges or an intervening boundary contact throw.
   */
  export function prepareAnnularChart(
    input: IAutoMovieRecoveryAnnularChartPreparation.IInput,
  ): IAutoMovieRecoveryAnnularChartPreparation.IResult {
    return prepareRecoveryAnnularChart(input);
  }

  /**
   * Divides one oriented triangle disk into four equal-arclength sides.
   *
   * Supply finite coordinates in millimetres, physical vertex keys and the
   * complete oriented boundary. A qualified maximum corner turn anchors the
   * chart, using the physical keys and cyclic order to distinguish ties.
   * Without a qualified corner the least key anchors it. Quarter positions may
   * subdivide their incident boundary faces. The top and left sides reverse
   * their boundary order for increasing chart parameters.
   *
   * The result owns the chart arrays and reports measured perimeter and corner
   * selection. Ambiguous anchors, invalid topology or unrepresentable geometry
   * throw with the disk diagnostic.
   */
  export function prepareDiskChart(
    input: IAutoMovieRecoveryDiskChart.IInput,
  ): IAutoMovieRecoveryDiskChart.IResult {
    return prepareRecoveryDiskChart(input);
  }

  /**
   * Prepare a private disk from an orientable genus-zero component with
   * multiple boundaries by choosing cuts between its observed cycles. Positions
   * and measured cut lengths are in millimetres. Preserve source keys across
   * duplicated cut banks. An invalid topology or incomplete safe cut throws
   * through the supplied diagnostic policy.
   */
  export function analyzeMultiBoundaryChart(
    input: IAutoMovieRecoveryMultiBoundaryChart.IInput,
  ): IAutoMovieRecoveryMultiBoundaryChart.IResult {
    return analyzeRecoveryMultiBoundaryChart(input);
  }

  /**
   * Partition the unit UV square into a rectangular boundary collar and local
   * leaves. Supply side knots in bottom, right, top and left order, increasing
   * along chart u or v. Optional splits address an existing leaf with a global
   * UV position. Invalid coverage, collapsed bounds or exhausted leaf budget
   * throw.
   */
  export function prepareChartCollar(
    input: IAutoMovieRecoveryChartCollar.IInput,
  ): IAutoMovieRecoveryChartCollar.IResult {
    return prepareRecoveryChartCollar(input);
  }

  /**
   * Integrate physical-area weighted positions from affine source triangles
   * over a bounded, nonoverlapping unit-chart partition. Supply millimetre
   * positions, UV triangles and tensor knots or explicit leaves. Optional
   * physical-gradient observations carry the supplied exchange length in
   * millimetres. Invalid coverage or unresolved observation limits throw.
   */
  export function collectChartAreaObservations(
    input: IAutoMovieRecoveryChartAreaObservations.IInput,
  ): IAutoMovieRecoveryChartAreaObservations.IResult {
    return collectRecoveryChartAreaObservations(input);
  }

  /**
   * Iterate the selected chart receipts after the common boundary-network pass.
   *
   * Keep the supplied source arrays and boundary owner valid until the iterator
   * finishes. If the shared network fails, each chart tries its own network.
   * Read the receipt's `type` for network refusal, local fit refusal or a
   * retained fit. A fit's qualification and shared-boundary continuity remain
   * independent.
   */
  export function* assembleChartBatch(
    input: IAutoMovieRecoveryChartBatch.IInput,
  ): Generator<IAutoMovieRecoveryChartBatch.IResult, void, void> {
    yield* assembleRecoveryChartBatch(input);
  }

  /**
   * Yield one chart position row and, when supplied, its two physical-gradient
   * rows. Pass unit-square UV, millimetre targets and nonzero tangent
   * operators. An out-of-chart observation or zero operator throws when
   * requested. Earlier valid rows remain available to the caller.
   */
  export function* streamChartFitRows(
    sample: IAutoMovieRecoveryChartFitRows.ISample,
  ): Generator<IAutoMovieRecoveryChartFitRows.IRow, void, void> {
    yield* streamRecoveryChartFitRows(sample);
  }

  /**
   * Assemble fitted chart coefficients through the declared shared boundary
   * registry. A common oriented boundary interval reuses its coefficient IDs,
   * including reversed uses. Records list unmatched spans when neighboring
   * partitions differ. Conflicting values at one declared address throw.
   */
  export function assembleRecoveryChart(
    charts: IAutoMovieRecoveryChartAssembly.ICharts,
  ): IAutoMovieRecoveryChartAssembly.IResult {
    return assembleRecoveryChartImplementation(charts);
  }

  /**
   * Create a boundary owner for one fit policy in millimetres. For each
   * declared physical path, return a fitted cubic and its normalized phase
   * registration. Reversed paths share the canonical fit. A conflicting
   * measurement for an existing path throws. Keep the owner alive across all
   * chart requests in the selected network.
   */
  export function createChartBoundary(
    policy: IAutoMovieRecoveryChartBoundary.IPolicy,
  ): IAutoMovieRecoveryChartBoundary.IResult {
    return createRecoveryChartBoundary(policy);
  }

  /**
   * Insert registered base-edge cuts into the copied chart banks. Use registry
   * state from the same boundary selection. Preserve original triangle order
   * where faces are split and return the maximum measured point displacement in
   * millimetres. Invalid ancestry, reversed incidence or a collapsed refined
   * triangle throws.
   */
  export function augmentChartBoundaryNetwork(
    input: IAutoMovieRecoveryChartBoundaryNetwork.IInput,
    context: IAutoMovieRecoveryChartBoundaryNetworkRegistry.IResult,
  ): number {
    return augmentRecoveryChartBoundaryNetwork(input, context);
  }

  /**
   * Bind the augmented chart sides to fitted maximal physical arcs. Supply the
   * same registered selection used for augmentation. Return each oriented side
   * with piece authority and normalized phase. Ambiguous or collapsed graph
   * segments throw.
   */
  export function bindChartBoundaryNetwork(
    input: IAutoMovieRecoveryChartBoundaryNetwork.IInput,
    context: IAutoMovieRecoveryChartBoundaryNetworkRegistry.IResult,
  ): IAutoMovieRecoveryChartBoundaryNetwork.IResult {
    return bindRecoveryChartBoundaryNetwork(input, context);
  }

  /**
   * Create the registry for one selected boundary network. Borrow its
   * millimetre inputs and copy chart banks for later augmentation. Canonicalize
   * insertion fractions under ordered base-edge identities. Conflicting keys,
   * invalid insertion provenance or ambiguous chart identity throw.
   */
  export function createChartBoundaryNetworkRegistry(
    input: IAutoMovieRecoveryChartBoundaryNetwork.IInput,
  ): IAutoMovieRecoveryChartBoundaryNetworkRegistry.IResult {
    return createRecoveryChartBoundaryNetworkRegistry(input);
  }

  /**
   * Minimize a supplied sparse Gram quadratic on three original-coordinate
   * control bounds. Supply an exactly symmetric Gram matrix with nonnegative
   * diagonal, three right-hand-side axes and a positive safe attempt budget.
   * Omitted initial values start at projected zero. When supplied, initial
   * values must already be finite and feasible. Returns the best feasible
   * retained iterate and its projected-gradient measure, including when the
   * attempt cap is exhausted. Malformed data, invalid budgets and a
   * nonrepresentable Gram row norm throw.
   */
  export function solveChartBox(
    input: IAutoMovieRecoveryChartBoxSolve.IInput,
  ): IAutoMovieRecoveryChartBoxSolve.IResult {
    return solveRecoveryChartBox(input);
  }

  /**
   * Flatten an acyclic set of affine control relations over original control
   * IDs. Fixed coordinates and returned constants use millimetres. Retain
   * signed coefficients, combine duplicate terms and omit exact zero sums.
   * Supply finite fixed positions and weights, valid integer IDs, a positive
   * safe term cap and a nonnegative safe depth cap. Cycles, conflicts, budget
   * exhaustion and overflowing composition throw.
   */
  export function relateChartControls(
    input: IAutoMovieRecoveryChartControlRelations.IInput,
  ): IAutoMovieRecoveryChartControlRelations.IResult {
    return relateRecoveryChartControls(input);
  }

  /**
   * Admit one chart enclosure, control registry and weighted observations
   * before building a sparse fit. Positions and enclosure use millimetres. The
   * returned preparation carries the origin and scale that normalize the fit.
   * An unordered box, bad identities or nonpositive weights throw.
   */
  export function prepareChartFit(
    input: IAutoMovieRecoveryChartFit.IInput,
  ): IAutoMovieRecoveryChartFitPrepare.IResult {
    return prepareRecoveryChartFit(input);
  }

  /**
   * Measure a solved chart's original weighted errors in millimetres. Report
   * the first strict worst witness, numerical optimality, and the solver's
   * work. Keep the separate physical-gradient contribution visible when
   * present.
   */
  export function createChartFitReport(
    input: IAutoMovieRecoveryChartFit.IInput,
    prepared: IAutoMovieRecoveryChartFitPrepare.IResult,
    system: IAutoMovieRecoveryChartFitSystem.IResult,
    solution: IAutoMovieRecoveryChartFitSolve.IResult,
  ): IAutoMovieRecoveryChartFit.IResult {
    return createRecoveryChartFitReport(input, prepared, system, solution);
  }

  /**
   * Split an oriented private source mesh along declared feature edges. Use
   * original occurrence IDs for topology and physical keys for equal positions
   * in millimetres. Report cut banks, input face lineage and any measured
   * midpoint displacement bounds. Malformed incidence, topology or collapsed
   * refinement throws.
   */
  export function createFeatureChartCuts(
    input: IAutoMovieRecoveryFeatureChartCuts.IInput,
  ): IAutoMovieRecoveryFeatureChartCuts.IResult {
    return createRecoveryFeatureChartCuts(input);
  }

  /**
   * Solve the prepared chart's sparse bounded control problem and reconstruct
   * its original millimetre coefficient registry. A warm start, when supplied,
   * must address every coefficient inside the original enclosure. An
   * unqualified reconstruction throws.
   */
  export function solveChartFit(
    input: IAutoMovieRecoveryChartFit.IInput,
    prepared: IAutoMovieRecoveryChartFitPrepare.IResult,
    system: IAutoMovieRecoveryChartFitSystem.IResult,
  ): IAutoMovieRecoveryChartFitSolve.IResult {
    return solveRecoveryChartFit(input, prepared, system);
  }

  /**
   * Assemble weighted sparse normal equations from admitted chart
   * correspondence rows. Include optional signed physical-gradient observations
   * in the same declared units. Keep rank results and unsupported information
   * separate from the numerical system. Malformed chart-local rows throw.
   */
  export function createChartFitSystem(
    input: IAutoMovieRecoveryChartFit.IInput,
    prepared: IAutoMovieRecoveryChartFitPrepare.IResult,
  ): IAutoMovieRecoveryChartFitSystem.IResult {
    return createRecoveryChartFitSystem(input, prepared);
  }

  /**
   * Publish a fitted rectangular leaf atlas using declared canonical boundary
   * intervals. Outer edges carry the original fitted boundary span and
   * orientation. Internal master edges keep their fitted coefficient owners.
   * Incompatible declarations or restrictions throw.
   */
  export function assembleChartLeaf(
    charts: IAutoMovieRecoveryChartLeafAssembly.ICharts,
  ): IAutoMovieRecoveryChartLeafAssembly.IResult {
    return assembleRecoveryChartLeaf(charts);
  }

  /**
   * Define bicubic control relations for a complete axis-aligned unit-square
   * leaf partition. Shared UV endpoints identify common controls. Fine
   * subdivisions of one master boundary use its restriction. Invalid coverage,
   * nonnested overlaps, inconsistent equations or exceeded control counts
   * throw.
   */
  export function createChartLeafControls(
    input: IAutoMovieRecoveryChartLeafControls.IInput,
  ): IAutoMovieRecoveryChartLeafControls.IResult {
    return createRecoveryChartLeafControls(input);
  }

  /**
   * Fit a boundary collar and its bicubic leaf fields to observed
   * piecewise-linear source positions. Supply a chart enclosure and fit, row
   * and refinement budgets. An optional millimetre exchange length adds
   * physical-gradient rows. Attempted refinements retain the previous candidate
   * unless the objective improves without increasing original position RMS.
   */
  export function fitChartLeaf(
    input: IAutoMovieRecoveryChartLeafFit.IInput,
  ): IAutoMovieRecoveryChartLeafFit.IResult {
    return fitRecoveryChartLeaf(input);
  }

  /**
   * Build two physical tangent observation directions for one affine source
   * triangle and a leaf. Supply millimetre vertices, positive-oriented UV
   * coordinates and a positive leaf. The exchange length converts the
   * derivative targets to millimetres. Unresolved geometry or arithmetic
   * throws.
   */
  export function createChartPhysicalJet(
    input: IAutoMovieRecoveryChartPhysicalJet.IInput,
  ): IAutoMovieRecoveryChartPhysicalJet.IResult {
    return createRecoveryChartPhysicalJet(input);
  }

  /**
   * Split a unit-square rectangular leaf and propagate opposite interface
   * endpoints until every shared interval is nested or disjoint. Use global UV
   * split positions and stable leaf IDs. Invalid coverage, colliding child IDs
   * or an exceeded leaf budget throw without changing the input.
   */
  export function closeChartRefinement(
    input: IAutoMovieRecoveryChartRefinementClosure.IInput,
  ): IAutoMovieRecoveryChartRefinementClosure.IResult {
    return closeRecoveryChartRefinement(input);
  }

  /**
   * Prepare private scalar-clipped source-cell observations. Keep the supplied
   * source incidence and heights unchanged across queries. Each query supplies
   * the complete original face population intersecting its closed interval in
   * ascending order. Results report unclassified connectivity, boundary and
   * contact evidence.
   */
  export function createEventRegion(
    source: IAutoMovieRecoveryEventRegion.ISource,
  ): (
    query: IAutoMovieRecoveryEventRegion.IQuery,
  ) => IAutoMovieRecoveryEventRegion.IResult {
    return createRecoveryEventRegion(source);
  }

  /**
   * Clip the supplied ordered original faces against finite closed scalar
   * bounds in one prepared event-region source. Return temporary private cells
   * and their original face and edge associations. Invalid bounds, candidate
   * addresses or lost source-edge support throw.
   */
  export function createEventRegionCells(
    source: IAutoMovieRecoveryEventRegion.ISource,
    prepared: IAutoMovieRecoveryEventRegionSource.IResult,
    query: IAutoMovieRecoveryEventRegion.IQuery,
  ): IAutoMovieRecoveryEventRegionCells.IResult {
    return createRecoveryEventRegionCells(source, prepared, query);
  }

  /**
   * Attach observed boundary ports and contacts to a classified private
   * connectivity query. Use the same source, cell and topology records. Return
   * original support and qualification reasons; port metadata alone carries no
   * fitted chart.
   */
  export function createEventRegionPorts(
    source: IAutoMovieRecoveryEventRegion.ISource,
    prepared: IAutoMovieRecoveryEventRegionSource.IResult,
    work: IAutoMovieRecoveryEventRegionCells.IResult,
    topology: IAutoMovieRecoveryEventRegionTopology.IResult,
    query: IAutoMovieRecoveryEventRegion.IQuery,
  ): IAutoMovieRecoveryEventRegion.IResult {
    return createRecoveryEventRegionPorts(source, prepared, work, topology, query);
  }

  /**
   * Prepare source incidence, exact duplicate/collapse evidence and scalar
   * ranks for reusable event-region queries. Supply ordered source geometry and
   * aligned finite millimetre heights. Malformed source addresses or
   * inconsistent scalar data throw.
   */
  export function createEventRegionSource(
    source: IAutoMovieRecoveryEventRegion.ISource,
  ): IAutoMovieRecoveryEventRegionSource.IResult {
    return createRecoveryEventRegionSource(source);
  }

  /**
   * Describe components and boundary incidence in one clipped cell query.
   * Report orientability, vertex links, cycles and local unsupported conditions
   * from the supplied private incidence. Keep topology and later chart
   * qualification separate.
   */
  export function createEventRegionTopology(
    _source: IAutoMovieRecoveryEventRegion.ISource,
    prepared: IAutoMovieRecoveryEventRegionSource.IResult,
    work: IAutoMovieRecoveryEventRegionCells.IResult,
  ): IAutoMovieRecoveryEventRegionTopology.IResult {
    return createRecoveryEventRegionTopology(_source, prepared, work);
  }

  /**
   * Compute one unnormalized oriented face cross product in original triangle
   * order. Supply indexed source positions in millimetres. Each output vector
   * has square-millimetre components and magnitude twice the face area.
   */
  export function computeAtlasObservationNormals(
    input: IAutoMovieRecoveryAtlasObservationInput,
  ): number[][] {
    return computeRecoveryAtlasObservationNormals(input);
  }

  /**
   * Describe maximal declared feature paths and both coherent cut banks. Supply
   * the prepared original edge, face and occurrence associations. Return source
   * lineage along each path so its reverse bank retains the same physical
   * identity.
   */
  export function extractFeatureChartSeams(
    context: IAutoMovieRecoveryFeatureChartCutsSeams.IContext,
    fail: (reason: string) => never,
    edge: (a: number, b: number) => string,
    lex: (a: string, b: string) => number,
  ): IAutoMovieRecoveryFeatureChartCuts.IResult {
    return extractRecoveryFeatureChartSeams(context, fail, edge, lex);
  }

  /**
   * Insert conforming midpoint observations along colliding declared feature
   * edges. Positions and displacement bounds use millimetres. Keep source face
   * and physical key lineage across the split. A rounded midpoint that
   * collapses to an endpoint fails through the supplied handler.
   */
  export function subdivideFeatureChartCuts(
    input: IAutoMovieRecoveryFeatureChartCuts.IInput,
    source: IAutoMovieRecoveryObservedMeshTopology,
    features: Map<string, IAutoMovieRecoveryIndexedCrease>,
    collisions: Set<string>,
    physicalPositions: Map<string, Readonly<AutoMovieVector3Tuple>>,
    analyze: (
      vertices: readonly Readonly<AutoMovieVector3Tuple>[],
      triangles: readonly (readonly [number, number, number])[],
    ) => IAutoMovieRecoveryObservedMeshTopology,
    fail: (reason: string) => never,
    edge: (a: number, b: number) => string,
    lex: (a: string, b: string) => number,
  ): IAutoMovieRecoveryFeatureChartCutsSubdivide.IResult {
    return subdivideRecoveryFeatureChartCuts(
      input,
      source,
      features,
      collisions,
      physicalPositions,
      analyze,
      fail,
      edge,
      lex,
    );
  }

  /**
   * Creates a feature-chart topology observer with the supplied edge identity
   * and failure policies.
   *
   * The observer accepts oriented triangles with safe integer addresses in the
   * supplied millimetre positions. It reports measured areas, unit normals,
   * boundary cycles and edge-connected components in source order. Malformed or
   * unrepresentable topology calls the supplied failure handler.
   */
  export function inspectFeatureChartTopology(
    fail: (reason: string) => never,
    edge: (a: number, b: number) => string,
  ): (
    vertices: readonly Readonly<AutoMovieVector3Tuple>[],
    triangles: readonly (readonly [number, number, number])[],
  ) => IAutoMovieRecoveryObservedMeshTopology {
    return inspectRecoveryFeatureChartTopology(fail, edge);
  }

  /**
   * Prepare private four-sided charts from the declared feature-cut source.
   * Keep original face and physical key ancestry in millimetres. Closed or
   * unqualified components and exhausted chart capacity remain explicit
   * unsupported records.
   */
  export function prepareFeatureChart(
    input: IAutoMovieRecoveryFeatureChartPreparation.IInput,
  ): IAutoMovieRecoveryFeatureChartPreparation.IResult {
    return prepareRecoveryFeatureChart(input);
  }

  /**
   * Project an input onto the declared saved observation policy. Retain
   * explicit values and vector references. An omitted optional critical policy
   * stays absent. Source geometry and extra runtime properties stay with the
   * caller.
   */
  export function createObservationPolicy(
    input: IAutoMovieRecoveryInput,
  ): Omit<IAutoMovieRecoveryInput, "verticesMm" | "triangles"> {
    return createRecoveryObservationPolicy(input);
  }

  /**
   * Encode computed `NaN`, positive infinity and negative infinity as distinct
   * JSON strings. Preserve finite measurements in their original units and
   * signed zero in memory.
   */
  export function encodeDiagnosticNumber(
    value: number,
  ): AutoMovieDiagnosticNumber {
    return encodeRecoveryDiagnosticNumber(value);
  }

  /**
   * Filter a borrowed finite row-major grayscale raster with sigma in pixels.
   * Omit derivative to smooth; select `x` or `y` for a first derivative along
   * that pixel axis. Return a new raster of the same dimensions. Supply
   * positive dimensions, matching storage and positive sigma.
   */
  export function filterImageGaussian(
    source: Float64Array,
    width: number,
    height: number,
    sigma: number,
    derivative: "none" | "x" | "y" = undefined!,
  ): Float64Array {
    return filterRecoveryImageGaussian(source, width, height, sigma, derivative);
  }

  /**
   * Bound the positions reachable by a single affine chart row in millimetres.
   *
   * Repeated control IDs combine in input order using binary64 addition. The
   * resulting coefficients and the common box values define an exact dyadic
   * calculation. Endpoints round outward and `minimumDistanceMm` is
   * approximate. `infeasibleAtTolerance` uses the exact strict comparison for
   * this row, so equality is admitted. Joint feasibility across rows requires a
   * separate fit.
   *
   * @throws If the row has unordered bounds, negative control IDs, a
   *   nonpositive tolerance, or an invalid or exceeded raw-term limit.
   */
  export function computeReachableChartBox(
    input: IAutoMovieAffineBoxBound.IInput,
  ): IAutoMovieAffineBoxBound.IResult {
    return computeReachableRecoveryChartBox(input);
  }
}
