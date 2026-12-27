import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import { READABLE_VERTEX_PATCHES } from "./READABLE_VERTEX_PATCHES";
import { addRenderShaderPatch } from "./addRenderShaderPatch";

/** Register an engine patch that preserves positions or has a matching CPU reader. */
export function addReadableVertexPatch(
  material: THREE.Material,
  patch: IAutoMovieRenderMaterialShaderPatch,
): void {
  if (!READABLE_VERTEX_PATCHES.has(patch)) {
    const marked: IAutoMovieRenderMaterialShaderPatch = Object.isExtensible(
      patch,
    )
      ? patch
      : { ...patch };
    READABLE_VERTEX_PATCHES.add(marked);
    addRenderShaderPatch(material, Object.freeze(marked));
    return;
  }
  addRenderShaderPatch(material, patch);
}
