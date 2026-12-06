import type * as THREE from "three";

/** One counter-clockwise triangle of a surface face's outline. */
export interface ISurfaceOutlineCell {
  /** The first corner. */
  a: THREE.Vector2;

  /** The second corner. */
  b: THREE.Vector2;

  /** The third corner. */
  c: THREE.Vector2;
}
