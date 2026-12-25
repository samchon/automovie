import type * as THREE from "three";

import { readSkinSlopes } from "../scene-assembly/readSkinSlopes";
import type { DrawBinding } from "./DrawBinding";
import { SPARSE_MORPH_SENTINEL_TEXTURES } from "./SPARSE_MORPH_SENTINEL_TEXTURES";
import type { createSkinSlopeUniforms } from "./createSkinSlopeUniforms";

/**
 * Point the uniform at the drawn geometry's own slopes. A geometry without any has
 * no `skinSlope` attribute, so WebGL reads the count zero and no texel is read.
 */
export function createSkinSlopeBinding(
  uniforms: ReturnType<typeof createSkinSlopeUniforms>,
): DrawBinding {
  return (
    _renderer: THREE.WebGLRenderer,
    geometry: THREE.BufferGeometry,
  ): void => {
    uniforms.automovieSkinSlopes.value =
      readSkinSlopes(geometry)?.texture ??
      SPARSE_MORPH_SENTINEL_TEXTURES.posEntries;
  };
}
