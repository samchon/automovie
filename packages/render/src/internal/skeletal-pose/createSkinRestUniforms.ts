import * as THREE from "three";

import { SPARSE_MORPH_SENTINEL_TEXTURES } from "./SPARSE_MORPH_SENTINEL_TEXTURES";

/** The uniform that a skin's influences beyond the four attributes are read from. */
export function createSkinRestUniforms(): {
  automovieSkinRestPairs: THREE.IUniform<THREE.DataArrayTexture>;
} {
  return {
    automovieSkinRestPairs: { value: SPARSE_MORPH_SENTINEL_TEXTURES.posEntries },
  };
}
