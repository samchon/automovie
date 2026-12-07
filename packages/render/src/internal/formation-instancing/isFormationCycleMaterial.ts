import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/IAutoMovieRenderMaterialShaderPatch";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { FORMATION_CYCLE_PATCH_KEY } from "./FORMATION_CYCLE_PATCH_KEY";

/**
 * Whether a material carries the formation cycle's shader patch, whatever other
 * patches it carries beside it.
 */
export function isFormationCycleMaterial(
  material: THREE.Material,
): boolean {
  return readMaterialShaderPatches(material).some(
    (patch: IAutoMovieRenderMaterialShaderPatch): boolean =>
      patch.key === FORMATION_CYCLE_PATCH_KEY,
  );
}
