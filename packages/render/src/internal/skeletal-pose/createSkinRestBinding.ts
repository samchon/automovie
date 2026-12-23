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
 *
 * @throws When the table is wider than the device's textures.
 */
export function createSkinRestBinding(
  uniforms: ReturnType<typeof createSkinRestUniforms>,
): DrawBinding {
  return (renderer: THREE.WebGLRenderer, geometry: THREE.BufferGeometry): void => {
    const rest: ISkinRest | undefined = readSkinRest(geometry);
    const limit: number | undefined = renderer.capabilities?.maxTextureSize;
    const width: number = rest?.texture.image.width ?? 1;
    if (limit !== undefined && width > limit)
      throw new Error(
        `The skin's influences beyond four in a vertex need a texture ${width} texels wide, and this device allows ${limit}. Split the mesh.`,
      );
    uniforms.automovieSkinRestPairs.value =
      rest?.texture ?? SPARSE_MORPH_SENTINEL_TEXTURES.posEntries;
  };
}
