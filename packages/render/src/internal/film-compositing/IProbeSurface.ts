import type * as THREE from "three";

/** One drawn surface as a light probe meets it. */
export interface IProbeSurface {
  /** World bounds of the surface. */
  readonly box: THREE.Box3;

  /**
   * World corners of its triangles, `x, y, z` for each, or `null` for lines and
   * points. Read only for a probe inside the bounds.
   */
  readonly triangles: () => Float64Array | null;
}
