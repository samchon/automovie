import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Observed critical scalar level and adjacent source link components at one
 * canonical vertex.
 */
export interface IAutoMovieMeshCriticalVertex {
  /** Canonical representative vertex address in the original registered mesh. */
  vertex: number;

  /** Signed source scalar height of the vertex in millimetres. */
  level: number;

  /** Original registered Cartesian vertex position in millimetres. */
  p: AutoMovieVector3Tuple;

  /** Count of connected components in the lower source link. */
  lower: number;

  /** Count of connected components in the upper source link. */
  upper: number;

  /** Whether an incident link neighbor shares this vertex's exact scalar level. */
  flat: boolean;

  /** Whether the original source link is a connected simple cycle. */
  manifold: boolean;

  /**
   * Whether the faces around the vertex form one open fan, as at the border of
   * an open mesh. Where both this and `manifold` are false, the mesh is no
   * surface at the vertex.
   */
  border: boolean;

  /**
   * Whether the mesh is no surface at the vertex only through what lies at its
   * own height, such as an edge there with three faces. Cuts from below and from
   * above are then still those of a surface. False where `manifold` or `border`
   * is true.
   */
  planar: boolean;
}
