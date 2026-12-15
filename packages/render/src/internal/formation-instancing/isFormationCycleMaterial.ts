import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import { FORMATION_CYCLE_PATCHES } from "./FORMATION_CYCLE_PATCHES";

/**
 * Whether a material carries the formation cycle's shader patch, whatever other
 * patches it carries beside it.
 */
export function isFormationCycleMaterial(
  patches: readonly IAutoMovieRenderMaterialShaderPatch[],
): boolean {
  return patches.some(
    (patch: IAutoMovieRenderMaterialShaderPatch): boolean =>
      FORMATION_CYCLE_PATCHES.has(patch),
  );
}
