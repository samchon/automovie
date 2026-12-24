import type * as THREE from "three";

import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";
import { SPARSE_MORPH_NORMAL_INDEX } from "../scene-assembly/SPARSE_MORPH_NORMAL_INDEX";
import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";
import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";
import { SPARSE_MORPH_SENTINEL_TEXTURES } from "./SPARSE_MORPH_SENTINEL_TEXTURES";
import { writeSparseMorphInfluences } from "./writeSparseMorphInfluences";

/**
 * Copy one draw call's geometry sparse morph layout and live influences into
 * a material's uniform holders, with no heap allocation once its influence
 * storage has the region's size.
 *
 * When the geometry has no sparse layout or every influence is zero, the
 * uniforms reset to the immutable 1x1 sentinel textures and zero activity flags
 * so the vertex shader skips texel fetches and never retains disposed textures.
 */
export function syncSparseMorphUniforms(
  uniforms: ISparseMorphUniforms,
  geometry: THREE.BufferGeometry,
  influences: readonly number[] | undefined,
): void {
  const layout: ISparseMorphLayout | undefined =
    readSparseMorphLayout(geometry);
  if (
    layout === undefined ||
    influences === undefined ||
    influences.length === 0
  ) {
    resetInactive(uniforms);
    return;
  }
  if (!writeSparseMorphInfluences(uniforms, influences, layout.targetCount)) {
    resetInactive(uniforms);
    return;
  }
  if (layout.posEntryCount > 0) {
    uniforms.automovieMorphPosOffsets.value = layout.posOffsetTexture;
    uniforms.automovieMorphPosEntries.value = layout.posEntryTexture;
    uniforms.automovieMorphPosOffsetSize.value.copy(layout.posOffsetSize);
    uniforms.automovieMorphPosEntrySize.value.copy(layout.posEntrySize);
    uniforms.automovieMorphHasPos.value = 1;
  } else {
    uniforms.automovieMorphPosOffsets.value =
      SPARSE_MORPH_SENTINEL_TEXTURES.offsets;
    uniforms.automovieMorphPosEntries.value =
      SPARSE_MORPH_SENTINEL_TEXTURES.posEntries;
    uniforms.automovieMorphPosOffsetSize.value.set(1, 1);
    uniforms.automovieMorphPosEntrySize.value.set(1, 1);
    uniforms.automovieMorphHasPos.value = 0;
  }
  if (
    layout.hasNormals &&
    layout.normOffsetTexture !== null &&
    layout.normEntryTexture !== null &&
    layout.normOffsetSize !== null &&
    layout.normEntrySize !== null
  ) {
    uniforms.automovieMorphNormOffsets.value = layout.normOffsetTexture;
    uniforms.automovieMorphNormEntries.value = layout.normEntryTexture;
    uniforms.automovieMorphNormOffsetSize.value.copy(layout.normOffsetSize);
    uniforms.automovieMorphNormEntrySize.value.copy(layout.normEntrySize);
    uniforms.automovieMorphHasNorm.value = 1;
    uniforms.automovieMorphNormByPattern.value =
      SPARSE_MORPH_NORMAL_INDEX.byPattern(layout.targetCount) ? 1 : 0;
  } else {
    uniforms.automovieMorphNormOffsets.value =
      SPARSE_MORPH_SENTINEL_TEXTURES.offsets;
    uniforms.automovieMorphNormEntries.value =
      SPARSE_MORPH_SENTINEL_TEXTURES.normEntries;
    uniforms.automovieMorphNormOffsetSize.value.set(1, 1);
    uniforms.automovieMorphNormEntrySize.value.set(1, 1);
    uniforms.automovieMorphHasNorm.value = 0;
  }
}

function resetInactive(uniforms: ISparseMorphUniforms): void {
  uniforms.automovieMorphPosOffsets.value =
    SPARSE_MORPH_SENTINEL_TEXTURES.offsets;
  uniforms.automovieMorphPosEntries.value =
    SPARSE_MORPH_SENTINEL_TEXTURES.posEntries;
  uniforms.automovieMorphPosOffsetSize.value.set(1, 1);
  uniforms.automovieMorphPosEntrySize.value.set(1, 1);
  uniforms.automovieMorphNormOffsets.value =
    SPARSE_MORPH_SENTINEL_TEXTURES.offsets;
  uniforms.automovieMorphNormEntries.value =
    SPARSE_MORPH_SENTINEL_TEXTURES.normEntries;
  uniforms.automovieMorphNormOffsetSize.value.set(1, 1);
  uniforms.automovieMorphNormEntrySize.value.set(1, 1);
  uniforms.automovieMorphHasPos.value = 0;
  uniforms.automovieMorphHasNorm.value = 0;
}
