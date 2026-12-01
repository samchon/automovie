import {
  type AutoMovieVector3Tuple,
  type IAutoMovieMeshCriticalVertex,
  type IAutoMovieRecoveryChartBoundaryChordsRefinement,
  type IAutoMovieRecoveryChartLeafControls,
  type IAutoMovieRecoveryChartLeafFit,
  type IAutoMovieRecoveryContourFaceSupportCollection,
  type IAutoMovieRecoveryCriticalBracketsPreparation,
  type IAutoMovieRecoveryDiskBoundaryPreparation,
  type IAutoMovieRecoveryDiskChart,
  type IAutoMovieRecoveryImageChartAssert,
  type IAutoMovieRecoveryImageInput,
  type IAutoMovieRecoveryImageObservation,
  type IAutoMovieRecoveryImageSupportsPreparation,
  type IAutoMovieRecoveryInput,
  type IAutoMovieRecoveryMeshIncidencePreparation,
  type IAutoMovieRecoveryMeshSections,
  type IAutoMovieRecoveryMultiBoundarySurfaceAnalysis,
  type IAutoMovieRecoveryOrderedCuts,
  type IAutoMovieRecoveryOrderedLineage,
  type IAutoMovieRecoverySavedSectionCutsBinding,
  type IAutoMovieRecoverySectionObservation,
  type IAutoMovieRecoverySlabObservation,
  type IAutoMovieRecoverySourceLineage,
  type IAutoMovieRecoverySourceSlabsObservation,
  type IAutoMovieRecoverySourceTerminal,
  type IAutoMovieRecoverySourceTerminalsObservation,
} from "@automovie/interface";

import { analyzeRecoveryMultiBoundarySurface as analyzeRecoveryMultiBoundarySurfaceImplementation } from "./internal/analyzeRecoveryMultiBoundarySurface";
import { assertRecoveryImageChart as assertRecoveryImageChartImplementation } from "./internal/assertRecoveryImageChart";
import { bindRecoverySavedSectionCuts as bindRecoverySavedSectionCutsImplementation } from "./internal/bindRecoverySavedSectionCuts";
import { collectRecoveryContourFaceSupport as collectRecoveryContourFaceSupportImplementation } from "./internal/collectRecoveryContourFaceSupport";
import { extractRecoveryMeshSections as extractRecoveryMeshSectionsImplementation } from "./internal/extractRecoveryMeshSections";
import { observeRecoveryOrderedCuts as observeRecoveryOrderedCutsImplementation } from "./internal/observeRecoveryOrderedCuts";
import { observeRecoverySection as observeRecoverySectionImplementation } from "./internal/observeRecoverySection";
import { observeRecoverySourceSlabs as observeRecoverySourceSlabsImplementation } from "./internal/observeRecoverySourceSlabs";
import { observeRecoverySourceTerminals as observeRecoverySourceTerminalsImplementation } from "./internal/observeRecoverySourceTerminals";
import { prepareRecoveryChartLeafBoundary as prepareRecoveryChartLeafBoundaryImplementation } from "./internal/prepareRecoveryChartLeafBoundary";
import { prepareRecoveryCriticalBrackets as prepareRecoveryCriticalBracketsImplementation } from "./internal/prepareRecoveryCriticalBrackets";
import { prepareRecoveryDiskBoundary as prepareRecoveryDiskBoundaryImplementation } from "./internal/prepareRecoveryDiskBoundary";
import { prepareRecoveryImageSupports as prepareRecoveryImageSupportsImplementation } from "./internal/prepareRecoveryImageSupports";
import { prepareRecoveryMeshIncidence as prepareRecoveryMeshIncidenceImplementation } from "./internal/prepareRecoveryMeshIncidence";
import { refineRecoveryChartBoundaryChords as refineRecoveryChartBoundaryChordsImplementation } from "./internal/refineRecoveryChartBoundaryChords";

/** Public operations for Auto Movie Recovery Shape. */
export namespace AutoMovieRecoveryShape {
  /**
   * Measures one connected surface with complete boundary cycles.
   *
   * Supply oriented triangles with safe integer addresses in the supplied
   * millimetre positions. The result contains their directed incidence,
   * physical edge lengths and summed area in square millimetres. Invalid
   * geometry, disconnected faces or ambiguous links call the supplied failure
   * handler.
   */
  export function analyzeMultiBoundarySurface(
    vertices: readonly Readonly<AutoMovieVector3Tuple>[],
    triangles: readonly (readonly [number, number, number])[],
    fail: (reason: string) => never,
    edgeKey: (a: number, b: number) => string,
  ): IAutoMovieRecoveryMultiBoundarySurfaceAnalysis.IResult {
    return analyzeRecoveryMultiBoundarySurfaceImplementation(
      vertices,
      triangles,
      fail,
      edgeKey,
    );
  }

  /**
   * Admit the metric pixel chart and verify measured row/cell coordinates.
   * Adjacent occupied rows must form one eight-connected foreground component.
   * The relative binary64 bound covers arithmetic roundoff, not segmentation or
   * camera uncertainty. A chart whose frame offset overwhelms pixel increments
   * refuses instead of publishing aliased stations as calibrated measurements.
   */
  export function assertImageChart(
    view: Pick<
      IAutoMovieRecoveryImageInput["views"][number],
      "width" | "height" | "camera"
    >,
  ): IAutoMovieRecoveryImageChartAssert.IResult {
    return assertRecoveryImageChartImplementation(view);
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
    return bindRecoverySavedSectionCutsImplementation(input);
  }

  /**
   * Collect broad original-face support for a sampled cut contour. Union
   * incident faces at sampled source vertices and crossed edges. The result can
   * include a face that touched only an endpoint.
   */
  export function collectContourFaceSupport(
    points: IAutoMovieRecoveryContourFaceSupportCollection.IPoints,
    vertexFaces: ReadonlyMap<number, ReadonlySet<number>>,
    faceEdges: ReadonlyMap<string, ReadonlySet<number>>,
    edgeKey: (a: number, b: number) => string,
  ): Set<number> {
    return collectRecoveryContourFaceSupportImplementation(
      points,
      vertexFaces,
      faceEdges,
      edgeKey,
    );
  }

  /**
   * Extract cubic contour observations from a registered source mesh in
   * millimetres at automatic stations and critical brackets. An optional
   * section limit keeps a sorted prefix and reports the omitted coverage. A
   * lineage callback receives copied source face addresses, including local
   * failures and isolated contacts. Progress or lineage failure propagates.
   */
  export function extractMeshSections(
    input: IAutoMovieRecoveryInput,
    progress?: (phase: string, completed: number, total: number) => void,
    sectionLimit?: number,
    onSourceLineage?: (observation: IAutoMovieRecoverySourceLineage) => void,
  ): IAutoMovieRecoveryMeshSections {
    return extractRecoveryMeshSectionsImplementation(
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
   * bound source lineage. Mismatched identity, frame, incidence or saved
   * populations throw.
   */
  export function observeOrderedCuts(
    input: IAutoMovieRecoveryOrderedLineage.IInput,
  ): IAutoMovieRecoveryOrderedCuts {
    return observeRecoveryOrderedCutsImplementation(input);
  }

  /**
   * Observe every contour on one fixed registered millimetre plane. A
   * collection name can prefix curve identities. The optional lineage observer
   * receives original supporting face addresses after local fitting, even for
   * refused contours. Observer exceptions propagate.
   */
  export function observeSection(
    input: IAutoMovieRecoverySectionObservation.IInput,
  ): IAutoMovieRecoverySectionObservation.IResult {
    return observeRecoverySectionImplementation(input);
  }

  /**
   * Attach measured source components to observed section port identities. Use
   * complete retained cuts and requested registered millimetre bounds. Actual
   * segment and contact provenance establishes port support. Missing sections
   * or missing required exact evidence throw.
   */
  export function observeSourceSlabs(
    input: IAutoMovieRecoverySourceSlabsObservation.IInput,
  ): IAutoMovieRecoverySlabObservation[] {
    return observeRecoverySourceSlabsImplementation(input);
  }

  /**
   * Observe distal extrema and critical brackets from the original faces
   * supporting a supplied closed loop. Positions and levels are millimetres.
   * Report finite extremum ties and qualified tips separately. A source maximum
   * without a finite outward bound throws.
   */
  export function observeSourceTerminals(
    input: IAutoMovieRecoverySourceTerminalsObservation.IInput,
  ): IAutoMovieRecoverySourceTerminal[] {
    return observeRecoverySourceTerminalsImplementation(input);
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
  ): (Readonly<AutoMovieVector3Tuple> | null)[] {
    return prepareRecoveryChartLeafBoundaryImplementation(input, registry);
  }

  /**
   * Replace eligible critical sweep levels with neighboring brackets. Levels
   * and step use millimetres. Return the selected brackets and source vertices
   * that remain unsupported. Flat or unresolved local topology retains a
   * diagnostic.
   */
  export function prepareCriticalBrackets(
    criticals: IAutoMovieMeshCriticalVertex[],
    heights: readonly number[],
    stepMm: number,
    levels: Set<number>,
    diagnostics: string[],
    topologyGaps: IAutoMovieRecoveryMeshSections["topologyGaps"],
  ): IAutoMovieRecoveryCriticalBracketsPreparation.IResult {
    return prepareRecoveryCriticalBracketsImplementation(
      criticals,
      heights,
      stepMm,
      levels,
      diagnostics,
      topologyGaps,
    );
  }

  /**
   * Choose a stable starting occurrence on an oriented private disk boundary
   * and measure its four physical perimeter quarters. Positions and measured
   * offsets use millimetres. Use the supplied corner threshold in degrees and
   * preserve the boundary's coherent direction.
   */
  export function prepareDiskBoundary(
    input: IAutoMovieRecoveryDiskChart.IInput,
    fail: (reason: string) => never,
  ): IAutoMovieRecoveryDiskBoundaryPreparation.IResult {
    return prepareRecoveryDiskBoundaryImplementation(input, fail);
  }

  /**
   * Prepare a common row domain for admitted calibrated silhouette supports.
   * Keep each supplied measured row inside the common millimetre interval. A
   * view's missing stations interpolate only within its measured domain. Reject
   * invalid views, a deficient shared interval or an exceeded row budget.
   */
  export function prepareImageSupports(
    observation: IAutoMovieRecoveryImageObservation,
    limits: IAutoMovieRecoveryImageSupportsPreparation.ILimits,
  ): IAutoMovieRecoveryImageSupportsPreparation.IResult {
    return prepareRecoveryImageSupportsImplementation(observation, limits);
  }

  /**
   * Prepare source vertex aliases and face incidence for an indexed observed
   * mesh. With coordinate aliases disabled, original vertex addresses stay
   * independent. Enable them only to join exactly equal positions. Return
   * original-face edge and vertex support.
   */
  export function prepareMeshIncidence(
    input: Pick<
      IAutoMovieRecoveryInput,
      "triangles" | "exactCoordinateAliases"
    >,
    vertices: IAutoMovieRecoveryInput["verticesMm"],
  ): IAutoMovieRecoveryMeshIncidencePreparation.IResult {
    return prepareRecoveryMeshIncidenceImplementation(input, vertices);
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
  ): IAutoMovieRecoveryChartBoundaryChordsRefinement.IResult {
    return refineRecoveryChartBoundaryChordsImplementation(input);
  }
}
