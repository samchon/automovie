import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";

/**
 * Non-enumerable symbol slot of per-material CSR sparse GPU morph uniform
 * holders (#5149).
 *
 * Keeping live `DataTexture`, `Float32Array`, and `Vector2` uniform holders
 * outside `material.userData` prevents Three's `Material.copy()`
 * (`JSON.parse(JSON.stringify(source.userData))`) from corrupting uniform
 * objects on `clone()` or breaking `material.toJSON()`.
 */
export const SPARSE_MORPH_UNIFORMS: ISymbolSlot<
  THREE.Material,
  ISparseMorphUniforms
> = createSymbolSlot("automovieSparseMorphUniforms");
