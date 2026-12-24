import type * as THREE from "three";

/**
 * The influences of a geometry's vertices beyond the four in `skinIndex` and
 * `skinWeight`, as a texture of (joint, weight) pairs, two in each texel.
 *
 * The geometry's `skinRest` attribute holds each vertex's first pair and its
 * number of pairs.
 */
export interface ISkinRest {
  /** The pairs, joint then weight, in the texture's own array. */
  readonly pairs: Float32Array;

  /** The texture the vertex shader reads. */
  readonly texture: THREE.DataArrayTexture;

  /** Release the texture. */
  readonly dispose: () => void;
}
