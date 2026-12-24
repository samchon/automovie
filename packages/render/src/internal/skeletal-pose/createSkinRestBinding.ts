import type * as THREE from "three";

import type { ISkinRest } from "../scene-assembly/ISkinRest";
import { readSkinRest } from "../scene-assembly/readSkinRest";
import type { DrawBinding } from "./DrawBinding";
import { SPARSE_MORPH_SENTINEL_TEXTURES } from "./SPARSE_MORPH_SENTINEL_TEXTURES";
import type { createSkinRestUniforms } from "./createSkinRestUniforms";

/**
 * Point the uniform at the drawn geometry's own table. A geometry whose
 * vertices need none has no `skinRest` attribute, so WebGL reads the count
 * zero and the empty table is never read.
 */
export function createSkinRestBinding(
  uniforms: ReturnType<typeof createSkinRestUniforms>,
): DrawBinding {
  return (
    _renderer: THREE.WebGLRenderer,
    geometry: THREE.BufferGeometry,
  ): void => {
    const rest: ISkinRest | undefined = readSkinRest(geometry);
    uniforms.automovieSkinRestPairs.value =
      rest?.texture ?? SPARSE_MORPH_SENTINEL_TEXTURES.posEntries;
  };
}
