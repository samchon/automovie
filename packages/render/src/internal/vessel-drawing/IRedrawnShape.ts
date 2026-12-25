import type * as THREE from "three";

/** The shape of a mesh that is drawn anew while its model plays. */
export interface IRedrawnShape {
  /** The shape that the model gives it. */
  readonly rest: THREE.BufferGeometry;

  /** Draw a shape that was made for this mesh. It is released with the next one. */
  readonly show: (geometry: THREE.BufferGeometry) => void;

  /** Draw triangles, by three vertices each or by an index. */
  readonly draw: (
    positions: Float32Array,
    normals: Float32Array,
    index?: readonly number[],
  ) => void;
}
