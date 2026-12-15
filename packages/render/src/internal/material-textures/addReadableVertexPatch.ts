import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import { READABLE_VERTEX_PATCHES } from "./READABLE_VERTEX_PATCHES";
import { addRenderShaderPatch } from "./addRenderShaderPatch";

/** Register an engine patch that preserves positions or has a matching CPU reader. */
export function addReadableVertexPatch(
  material: THREE.Material,
  patch: IAutoMovieRenderMaterialShaderPatch,
): void {
  READABLE_VERTEX_PATCHES.add(Object.freeze(patch));
  addRenderShaderPatch(material, patch);
}
