import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type {
  IAutoMovieRecoveryDirectedEdgeIncidence,
} from "../geometry/IAutoMovieRecoveryDirectedEdgeIncidence";

/**
 * Incidence and measured geometry of one admitted private feature-cut mesh.
 * Per-vertex/face arrays share the supplied mesh indexing; areas are square
 * millimetres and normals are unit vectors in the registered frame. Maps and
 * arrays are producer-owned mutable topology results.
 */
export interface IAutoMovieRecoveryObservedMeshTopology {
  /** The directed triangle incidences of each undirected edge, under its number. */
  edges: Map<number, IAutoMovieRecoveryDirectedEdgeIncidence[]>;

  /**
   * The numbers of the undirected edges at each vertex, as in `edges`.
   */
  vertexEdges: number[][];

  /** Per-vertex triangle ordinals in this current observation mesh. */
  incident: number[][];

  /** Triangle ordinals grouped by edge-connected component of this mesh. */
  components: number[][];

  /**
   * Triangle ordinal to connected-component ordinal in the admitted observation
   * mesh.
   */
  faceComponent: Int32Array;

  /**
   * Admitted boundary cycles in deterministic traversal order; each entry
   * retains its own incidence rather than coordinate welding.
   */
  cycles: number[][];

  /**
   * Current triangle areas in square millimetres, aligned with the triangle
   * array.
   */
  areas: number[];

  /**
   * Unit normals aligned with the current triangles, including subdivision;
   * these remain observation evidence.
   */
  normals: Readonly<AutoMovieVector3Tuple>[];
}
