import type * as THREE from "three";

import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";

/**
 * Weak-keyed registry of per-material CSR sparse GPU morph uniform holders
 * (#5149).
 *
 * Keeping live `DataTexture`, `Float32Array`, and `Vector2` uniform holders
 * outside `material.userData` prevents Three's `Material.copy()`
 * (`JSON.parse(JSON.stringify(source.userData))`) from corrupting uniform
 * objects on `clone()` or breaking `material.toJSON()`.
 */
export const SPARSE_MORPH_UNIFORMS: WeakMap<
  THREE.Material,
  ISparseMorphUniforms
> = new WeakMap();
