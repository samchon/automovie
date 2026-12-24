import type * as THREE from "three";

/** What a triangle list fixes for every pose of its vertices. */
export interface ITriangleConnectivity {
  /** Vertex indices, three per triangle. */
  readonly triangles: Uint32Array;

  /** Each vertex of the triangles once. */
  readonly vertices: Uint32Array;

  /** Whether the triangles close at these positions, inside these bounds. */
  readonly closes: (
    positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
    bounds: THREE.Box3,
  ) => boolean;
}
