import type * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { createAlbedoMaterial } from "../material-textures/createAlbedoMaterial";
import { applyStructuralMode } from "../render-modes/applyStructuralMode";
import { overrideRenderModeMaterials } from "../render-modes/overrideRenderModeMaterials";

/**
 * Each surface unlit in its material's base colour, the material channel of a
 * neural renderer that is given lighting separately.
 */
export const ALBEDO_PASS: IAutoMovieRenderPass = {
  id: "albedo",
  label: "Base colour",
  description: "Each surface in its material's base colour without light, on black.",
  parameters: [],
  apply: (scene: THREE.Scene): IAutoMovieRenderModeHandle =>
    applyStructuralMode(
      scene,
      (): IAutoMovieRenderModeHandle =>
        overrideRenderModeMaterials(scene, "albedo", createAlbedoMaterial, {
          coverage: false,
        }),
    ),
};
