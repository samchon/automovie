import type * as THREE from "three";

import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";
import { SPARSE_MORPH_SENTINEL_TEXTURES } from "./SPARSE_MORPH_SENTINEL_TEXTURES";

/** Free the influence texture of a uniform set, if it has one. */
export function releaseSparseMorphInfluences(
  uniforms: ISparseMorphUniforms,
): void {
  const table: THREE.DataArrayTexture = uniforms.automovieMorphInfluenceTable.value;
  if (table === SPARSE_MORPH_SENTINEL_TEXTURES.posEntries) return;
  uniforms.automovieMorphInfluenceTable.value =
    SPARSE_MORPH_SENTINEL_TEXTURES.posEntries;
  uniforms.automovieMorphInfluenceTableSize.value.set(0, 0);
  table.dispose();
}
