import * as THREE from "three";

/**
 * Drawn world surface of one part.
 */
export interface ICollisionSurface {
  /**
   * World vertex positions by vertex index.
   */
  readonly values: readonly THREE.Vector3[];

  /**
   * Drawn nondegenerate triangles as vertex index triples.
   */
  readonly triangles: Uint32Array;

  /**
   * Distinct vertex indices used by the drawn triangles.
   */
  readonly drawn: Uint32Array;

  /**
   * Pose error of each position in world metres.
   */
  readonly error: number;

  /**
   * Whether every drawn edge is traversed equally in both directions, so the
   * surface bounds a solid.
   */
  readonly closed: boolean;

  /**
   * World bounds of the drawn vertices.
   */
  readonly bounds: THREE.Box3;

  /**
   * The skin joint that dominates a vertex, for joint-scoped allowances.
   * Omitted for unskinned surfaces.
   */
  readonly label?: (vertex: number) => string | undefined;
}
