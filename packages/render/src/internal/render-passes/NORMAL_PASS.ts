import * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { applyStructuralMode } from "../render-modes/applyStructuralMode";
import { overrideRenderModeMaterials } from "../render-modes/overrideRenderModeMaterials";

/** The direction each surface faces, in the camera's frame. */
export const NORMAL_PASS: IAutoMovieRenderPass = {
  id: "normal",
  label: "Surface normal",
  description: "The direction each surface faces as colour, in the camera's frame.",
  parameters: [],
  apply: (scene: THREE.Scene): IAutoMovieRenderModeHandle =>
    applyStructuralMode(scene, (): IAutoMovieRenderModeHandle =>
      overrideRenderModeMaterials(
        scene,
        "normal",
        (): THREE.MeshNormalMaterial => new THREE.MeshNormalMaterial(),
        { reuse: true },
      ),
    ),
};
