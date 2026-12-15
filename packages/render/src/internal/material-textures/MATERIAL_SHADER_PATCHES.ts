import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";

/**
 * Weak-keyed registry of shader patches attached to each Three material.
 *
 * Storing patch records outside `material.userData` prevents Three's
 * `Material.copy()` (`JSON.parse(JSON.stringify(source.userData))`) from
 * stripping patch `apply` closures into broken plain objects on `clone()` or
 * breaking `material.toJSON()`.
 */
export const MATERIAL_SHADER_PATCHES: WeakMap<
  THREE.Material,
  readonly IAutoMovieRenderMaterialShaderPatch[]
> = new WeakMap();
