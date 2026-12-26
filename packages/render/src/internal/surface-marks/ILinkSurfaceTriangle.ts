import type * as THREE from "three";

/** One triangle of a link's surface with the carrier mesh and corners it came from. */
export interface ILinkSurfaceTriangle {
  /** The mesh that draws this triangle. */
  readonly mesh: THREE.Mesh;

  /** Vertex indices of the triangle in `mesh.geometry`. */
  readonly corners: readonly [number, number, number];

  /** Transform from link space at rest into `mesh`'s local space. */
  readonly toMesh: THREE.Matrix4;
}
