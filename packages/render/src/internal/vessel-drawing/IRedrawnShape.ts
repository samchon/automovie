import type * as THREE from "three";

/** The shape of a mesh that is drawn anew while its model plays. */
export interface IRedrawnShape {
  /** The shape that the model gives it. */
  readonly rest: THREE.BufferGeometry;

  /** Draw triangles, by three vertices each or by an index. */
  readonly draw: (
    positions: Float32Array,
    normals: Float32Array,
    index?: readonly number[],
  ) => void;
}
