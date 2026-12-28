import type {
  IAutoMovieRecoveryObservedMeshTopology,
} from "../observation/IAutoMovieRecoveryObservedMeshTopology";
import type {
  IAutoMovieRecoveryIndexedCrease,
} from "../reconstruction/IAutoMovieRecoveryIndexedCrease";
import type {
  IAutoMovieRecoveryFeatureChartCuts,
} from "./IAutoMovieRecoveryFeatureChartCuts";

/** Publish maximal feature arcs with their two actual coherent boundary banks. */

export namespace IAutoMovieRecoveryFeatureChartCutsSeams {
  /**
   * Input `context` of the operation: Publish maximal feature arcs with their
   * two actual coherent boundary banks.
   */
  export interface IContext {
    /**
     * Topology of the subdivided observation mesh before chart-local
     * extraction.
     */
    subdivided: IAutoMovieRecoveryObservedMeshTopology;

    /**
     * Crease-edge registry after required edge subdivision, retaining
     * original feature ownership, under the number of each edge.
     */
    expanded: Map<number, IAutoMovieRecoveryIndexedCrease>;

    /** Physical incidence identities aligned with the current vertex array. */
    physical: string[];

    /**
     * Directed halfedge occurrences retained in actual source-cell traversal
     * order.
     */
    occurrences: string[];

    /**
     * Per-chart map from shared source vertex indices to chart-local vertex
     * indices.
     */
    remap: Map<number, number>[];

    /**
     * Topology recomputed after subdivision, used to verify the emitted chart
     * incidence.
     */
    actual: IAutoMovieRecoveryObservedMeshTopology;

    /**
     * Shared source vertex index to chart-local index for the current
     * component.
     */
    localOf: Map<number, number>;

    /** Source component index to its emitted chart ordinal. */
    chartOf: Map<number, number>;

    /**
     * Prepared or fitted source charts in deterministic observation order,
     * including each independently retained feature piece.
     */
    charts: IAutoMovieRecoveryFeatureChartCuts.IResult["charts"];

    /**
     * Oriented triangle vertex-index triples addressing the paired position
     * array; indices are not control IDs.
     */
    triangles: [number, number, number][];

    /**
     * Admitted new boundary vertices with original edge identities and
     * explicit interpolation fractions.
     */
    insertions: IAutoMovieRecoveryFeatureChartCuts.IResult["insertions"];

    /**
     * Observed admission failures and qualification limits in production
     * order; an empty array adds no extra certificate.
     */
    diagnostics: string[];

    /**
     * Reported upper displacement introduced by admitted source-chart
     * subdivision, in millimetres.
     */
    observationDisplacementUpperMm: number;
  }
}
