import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";

/**
 * The patches of a material that has none: one list, so that a reader sees by
 * identity that nothing changed.
 */
export const NO_SHADER_PATCHES: readonly IAutoMovieRenderMaterialShaderPatch[] =
  Object.freeze([]);
