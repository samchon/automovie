import * as THREE from "three";

import { SPARSE_MORPH_MAX_TARGETS } from "../scene-assembly/SPARSE_MORPH_MAX_TARGETS";
import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";
import { SPARSE_MORPH_SENTINEL_TEXTURES } from "./SPARSE_MORPH_SENTINEL_TEXTURES";

/** Allocate a fresh sparse morph uniform set bound initially to inactive sentinels. */
export function createSparseMorphUniforms(): ISparseMorphUniforms {
  return {
    automovieMorphPosOffsets: {
      value: SPARSE_MORPH_SENTINEL_TEXTURES.offsets,
    },
    automovieMorphPosEntries: {
      value: SPARSE_MORPH_SENTINEL_TEXTURES.posEntries,
    },
    automovieMorphPosOffsetSize: { value: new THREE.Vector2(1, 1) },
    automovieMorphPosEntrySize: { value: new THREE.Vector2(1, 1) },
    automovieMorphNormOffsets: {
      value: SPARSE_MORPH_SENTINEL_TEXTURES.offsets,
    },
    automovieMorphNormEntries: {
      value: SPARSE_MORPH_SENTINEL_TEXTURES.normEntries,
    },
    automovieMorphNormOffsetSize: { value: new THREE.Vector2(1, 1) },
    automovieMorphNormEntrySize: { value: new THREE.Vector2(1, 1) },
    automovieMorphHasPos: { value: 0 },
    automovieMorphHasNorm: { value: 0 },
    automovieMorphInfluences: {
      value: new Float32Array(SPARSE_MORPH_MAX_TARGETS),
    },
  };
}
