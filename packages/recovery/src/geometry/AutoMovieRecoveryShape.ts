import type {
  AutoMovieVector3Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  AutoMovieRecoveryRefusalCode,
  IAutoMovieMeshCriticalVertex,
  IAutoMovieRecoveryChartBoundaryChordsRefinement,
  IAutoMovieRecoveryChartLeafControls,
  IAutoMovieRecoveryChartLeafFit,
  IAutoMovieRecoveryContourFaceSupportCollection,
  IAutoMovieRecoveryCriticalBracketsPreparation,
  IAutoMovieRecoveryDiskBoundaryPreparation,
  IAutoMovieRecoveryDiskChart,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageChartPreparation,
  IAutoMovieRecoveryImageInput,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryImageSupportsPreparation,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshIncidencePreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryMultiBoundarySurfaceAnalysis,
  IAutoMovieRecoveryOrderedCuts,
  IAutoMovieRecoveryOrderedLineage,
  IAutoMovieRecoverySavedSectionCutsBinding,
  IAutoMovieRecoverySectionObservation,
  IAutoMovieRecoverySlabObservation,
  IAutoMovieRecoverySourceLineage,
  IAutoMovieRecoverySourceSlabsObservation,
  IAutoMovieRecoverySourceTerminal,
  IAutoMovieRecoverySourceTerminalsObservation,
} from "../internal/contracts";

import {
  prepareRecoveryChartLeafBoundary,
} from "../internal/chart-boundaries/prepareRecoveryChartLeafBoundary";
import {
  prepareRecoveryDiskBoundary,
} from "../internal/chart-boundaries/prepareRecoveryDiskBoundary";
import {
  refineRecoveryChartBoundaryChords,
} from "../internal/chart-boundaries/refineRecoveryChartBoundaryChords";
import {
  analyzeRecoveryMultiBoundarySurface,
} from "../internal/chart-topology/analyzeRecoveryMultiBoundarySurface";
import {
  prepareRecoveryMeshIncidence,
} from "../internal/chart-topology/prepareRecoveryMeshIncidence";
import {
  prepareRecoveryImageChart,
} from "../internal/image-observations/prepareRecoveryImageChart";
import {
  prepareRecoveryImageSupports,
} from "../internal/image-observations/prepareRecoveryImageSupports";
import {
  keyRecoveryMeshEdge,
} from "../internal/mesh-topology/keyRecoveryMeshEdge";
import {
  readRecoveryMeshEdge,
} from "../internal/mesh-topology/readRecoveryMeshEdge";
import {
  bindRecoverySavedSectionCuts,
} from "../internal/section-connectivity/bindRecoverySavedSectionCuts";
import {
  collectRecoveryContourFaceSupport,
} from "../internal/section-connectivity/collectRecoveryContourFaceSupport";
import {
  extractRecoveryMeshSections,
} from "../internal/section-connectivity/extractRecoveryMeshSections";
import {
  observeRecoveryOrderedCuts,
} from "../internal/section-connectivity/observeRecoveryOrderedCuts";
import {
  observeRecoverySection,
} from "../internal/section-connectivity/observeRecoverySection";
import {
  observeRecoverySourceSlabs,
} from "../internal/section-connectivity/observeRecoverySourceSlabs";
import {
  observeRecoverySourceTerminals,
} from "../internal/section-connectivity/observeRecoverySourceTerminals";
import {
  prepareRecoveryCriticalBrackets,
} from "../internal/section-connectivity/prepareRecoveryCriticalBrackets";

/**
 * Measures recovered surface geometry and topology.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryShape {
  /**
   * Measures a connected oriented millimetre surface and all boundary cycles.
   *
   * Reports directed incidence, edge lengths and area in square millimetres.
   * Invalid geometry, disconnected faces or ambiguous links call the failure
   * handler with the reason and its code.
   */
  export function analyzeMultiBoundarySurface(
    vertices: readonly Readonly<AutoMovieVector3Tuple>[],
    triangles: readonly (readonly [number, number, number])[],
    fail: (reason: string, code: AutoMovieRecoveryRefusalCode) => never,
  ): IAutoMovieRecoveryMultiBoundarySurfaceAnalysis.IResult {
    return analyzeRecoveryMultiBoundarySurface(vertices, triangles, fail);
  }

  /**
   * Admit the metric pixel chart and verify measured row/cell coordinates.
   * Adjacent occupied rows must form one eight-connected foreground component.
   * The relative binary64 bound covers arithmetic roundoff, not segmentation or
   * camera uncertainty. A chart whose frame offset overwhelms pixel increments
   * refuses instead of publishing aliased stations as calibrated measurements.
   */
  export function prepareImageChart(
    view: Pick<
      IAutoMovieRecoveryImageInput["views"][number],
      "width" | "height" | "camera"
    >,
  ): IAutoMovieResult<IAutoMovieRecoveryImageChartPreparation.IResult, IAutoMovieRecoveryError.IAdmission, null> {
    return prepareRecoveryImageChart(view);
  }

  /**
   * Bind one fresh physical section cut to the complete saved raw contour
   * population. Match original contour ordinals, closure and source face
   * addresses. Saved curve names and publication indices remain
   * caller-attested. A mismatch returns `refused`; an admitted result returns
   * `bound` with current exact support.
   */
  export function bindSavedSectionCuts(
    input: IAutoMovieRecoverySavedSectionCutsBinding.IInput,
  ): IAutoMovieRecoverySavedSectionCutsBinding.IResult {
    return bindRecoverySavedSectionCuts(input);
  }

  /**
   * Collect broad original-face support for a sampled cut contour. Union
   * incident faces at sampled source vertices and crossed edges. The result can
   * include a face that touched only an endpoint.
   */
  export function collectContourFaceSupport(
    points: IAutoMovieRecoveryContourFaceSupportCollection.IPoints,
    vertexFaces: ReadonlyMap<number, ReadonlySet<number>>,
    faceEdges: ReadonlyMap<number, ReadonlySet<number>>,
  ): Set<number> {
    return collectRecoveryContourFaceSupport(points, vertexFaces, faceEdges);
  }

  /**
   * Extract cubic contour observations from a registered source mesh in
   * millimetres at the caller's step and wherever the shape changes. A height
   * of change has two sections in one plane, listed in `levels`. An optional
   * section limit keeps a sorted prefix and reports the omitted coverage. A
   * lineage callback receives copied source face addresses, including local
   * failures and isolated contacts. Progress or lineage failure propagates.
   */
  export function extractMeshSections(
    input: IAutoMovieRecoveryInput,
    progress?: AutoMovieRecoveryBudgetCallback.Progress,
    sectionLimit?: number,
    onSourceLineage?: (
      observation: IAutoMovieRecoverySourceLineage,
    ) => AutoMovieRecoveryBudgetCallback.ICheckpointStatus,
  ): IAutoMovieResult<
    IAutoMovieRecoveryMeshSections,
    | IAutoMovieRecoveryError.ICancelled
    | IAutoMovieRecoveryError.IAdmission
    | IAutoMovieRecoveryError.IUndecided,
    IAutoMovieRecoveryMeshSections | null
  > {
    return extractRecoveryMeshSections(
      input,
      progress,
      sectionLimit,
      onSourceLineage,
    );
  }

  /**
   * Reobserve named saved section planes in the original registered millimetre
   * frame. Supply byte-verified source and artifact identities, source
   * selection and original face mapping. The result records fresh raw cuts and
   * bound source lineage. Saved-cut refusals retain earlier bound sections
   * and the findings from the refused binding.
   */
  export function observeOrderedCuts(
    input: IAutoMovieRecoveryOrderedLineage.IInput,
  ): IAutoMovieResult<IAutoMovieRecoveryOrderedCuts, IAutoMovieRecoveryError, IAutoMovieRecoveryOrderedCuts | null> {
    return observeRecoveryOrderedCuts(input);
  }

  /**
   * Observe every contour on one fixed registered millimetre plane. A
   * collection name can prefix curve identities. The optional lineage observer
   * receives original supporting face addresses after local fitting, even for
   * refused contours. Observer exceptions propagate.
   */
  export function observeSection(
    input: IAutoMovieRecoverySectionObservation.IInput,
  ): IAutoMovieResult<
    IAutoMovieRecoverySectionObservation.IResult,
    IAutoMovieRecoveryError.ICancelled,
    null
  > {
    return observeRecoverySection(input);
  }

  /**
   * Attach measured source components to observed section port identities. Use
   * complete retained cuts and requested registered millimetre bounds. Actual
   * segment and contact provenance establishes port support. A pair whose bounds
   * were not observed is left out with a finding.
   */
  export function observeSourceSlabs(
    input: IAutoMovieRecoverySourceSlabsObservation.IInput,
  ): IAutoMovieResult<
    IAutoMovieRecoverySlabObservation[],
    IAutoMovieRecoveryError.ICancelled | IAutoMovieRecoveryError.IAdmission,
    IAutoMovieRecoverySlabObservation[] | null
  > {
    return observeRecoverySourceSlabs(input);
  }

  /**
   * Follow the source from each closed loop toward higher or lower heights, and
   * observe where it ends and which critical vertices it passes. Positions and
   * levels are millimetres. Report finite extremum ties and qualified tips
   * separately. A source end without a finite outward bound is refused.
   */
  export function observeSourceTerminals(
    input: IAutoMovieRecoverySourceTerminalsObservation.IInput,
  ): IAutoMovieResult<
    IAutoMovieRecoverySourceTerminal[],
    IAutoMovieRecoveryError.ICancelled | IAutoMovieRecoveryError.IAdmission,
    IAutoMovieRecoverySourceTerminal[] | null
  > {
    return observeRecoverySourceTerminals(input);
  }

  /**
   * Prepare fixed outer-collar coefficients from the declared fitted boundary
   * cubics. Use the registry's normalized UV interval addresses and millimetre
   * controls. An exterior leaf edge must stay inside one native boundary span.
   * Conflicting corner values or coefficient owners throw.
   */
  export function prepareChartLeafBoundary(
    input: IAutoMovieRecoveryChartLeafFit.IInput,
    registry: IAutoMovieRecoveryChartLeafControls.IResult,
  ): IAutoMovieResult<(Readonly<AutoMovieVector3Tuple> | null)[], IAutoMovieRecoveryError.IAdmission, null> {
    return prepareRecoveryChartLeafBoundary(input, registry);
  }

  /**
   * Put one cut below and one above each critical height, in the middle to the
   * neighbouring heights. All use millimetres. Return the brackets and the
   * source vertices that remain unsupported because their faces do not form one
   * closed fan or no height lies next to them.
   */
  export function prepareCriticalBrackets(
    criticals: IAutoMovieMeshCriticalVertex[],
    heights: readonly number[],
    levels: Set<number>,
    diagnostics: string[],
    topologyGaps: IAutoMovieRecoveryMeshSections["topologyGaps"],
  ): IAutoMovieRecoveryCriticalBracketsPreparation.IResult {
    return prepareRecoveryCriticalBrackets(
      criticals,
      heights,
      levels,
      diagnostics,
      topologyGaps,
    );
  }

  /**
   * Choose a stable starting occurrence on an oriented private disk boundary
   * and measure its physical length exactly. Positions and measured
   * offsets use millimetres. Use the supplied corner threshold in degrees and
   * preserve the boundary's coherent direction. A collapsed or ambiguous
   * boundary calls the failure handler with the reason and its code.
   */
  export function prepareDiskBoundary(
    input: IAutoMovieRecoveryDiskChart.IInput,
    fail: (reason: string, code: AutoMovieRecoveryRefusalCode) => never,
  ): IAutoMovieRecoveryDiskBoundaryPreparation.IResult {
    return prepareRecoveryDiskBoundary(input, fail);
  }

  /**
   * Prepare a common row domain for admitted calibrated silhouette supports.
   * Keep each supplied measured row inside the common millimetre interval. A
   * view's missing stations interpolate only within its measured domain. A
   * height whose edge the picture cuts is left out. A row with several runs is
   * read by its outer edges. Views and rows that cannot be used are left out and
   * named, and the result covers the others. Fewer than two usable views, a
   * missing shared interval or an exceeded budget give no result.
   */
  export function prepareImageSupports(
    observation: IAutoMovieRecoveryImageObservation,
    limits: IAutoMovieRecoveryImageSupportsPreparation.ILimits,
  ): IAutoMovieResult<
    IAutoMovieRecoveryImageSupportsPreparation.IResult,
    IAutoMovieRecoveryError.IAdmission,
    IAutoMovieRecoveryImageSupportsPreparation.IResult | null
  > {
    return prepareRecoveryImageSupports(observation, limits);
  }

  /**
   * Number an undirected mesh edge. The edge maps of the prepared incidence and
   * of the chart topology use this number. It is exact below 94 million
   * vertices and does not depend on the vertex count.
   */
  export function keyMeshEdge(a: number, b: number): number {
    return keyRecoveryMeshEdge(a, b);
  }

  /** The two vertices of a numbered mesh edge, the smaller one first. */
  export function readMeshEdge(key: number): [number, number] {
    return readRecoveryMeshEdge(key);
  }

  /**
   * Prepare source vertex aliases and face incidence for an indexed observed
   * mesh. With coordinate aliases disabled, original vertex addresses stay
   * independent. Enable them only to join exactly equal positions. Return
   * original-face edge and vertex support.
   */
  export function prepareMeshIncidence(
    input: Pick<IAutoMovieRecoveryInput, "triangles" | "exactCoordinateAliases">,
    vertices: IAutoMovieRecoveryInput["verticesMm"],
  ): IAutoMovieRecoveryMeshIncidencePreparation.IResult {
    return prepareRecoveryMeshIncidence(input, vertices);
  }

  /**
   * Split private map chords whose fixed endpoints lie on the same side of the
   * unit square. Insert one free map vertex at each source-PL midpoint in
   * millimetres. Keep both incident orientations and the original observed
   * boundary paths. Invalid incidence or a nonrepresentable subdivision
   * throws.
   */
  export function refineChartBoundaryChords(
    input: IAutoMovieRecoveryChartBoundaryChordsRefinement.IInput,
  ): IAutoMovieResult<IAutoMovieRecoveryChartBoundaryChordsRefinement.IResult, IAutoMovieRecoveryError.IAdmission, null> {
    return refineRecoveryChartBoundaryChords(input);
  }
}
