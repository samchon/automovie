import * as THREE from "three";

import { SPARSE_MORPH_SENTINEL_TEXTURES } from "./SPARSE_MORPH_SENTINEL_TEXTURES";

/** The uniform that the slopes of a skin's weights are read from. */
export function createSkinSlopeUniforms(): {
  automovieSkinSlopes: THREE.IUniform<THREE.DataArrayTexture>;
} {
  return {
    automovieSkinSlopes: { value: SPARSE_MORPH_SENTINEL_TEXTURES.posEntries },
  };
}
