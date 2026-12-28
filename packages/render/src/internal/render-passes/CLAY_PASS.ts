import * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { INSPECTION_PALETTE } from "../inspection-identity/INSPECTION_PALETTE";
import { overrideRenderModeMaterials } from "../render-modes/overrideRenderModeMaterials";

/**
 * Every surface in one grey, two-sided and lit by the scene's lights, so form
 * reads without the film's colours. A scene without lights draws it black.
 */
export const CLAY_PASS: IAutoMovieRenderPass = {
  id: "clay",
  label: "Clay",
  description: "Every surface in one grey under the scene's lights.",
  parameters: [],
  traits: { layers: "blend", overlay: true },
  apply: (scene: THREE.Scene): IAutoMovieRenderModeHandle =>
    overrideRenderModeMaterials(
      scene,
      "clay",
      (): THREE.Material => clay(INSPECTION_PALETTE.clay),
      { coverage: false, reuse: true },
    ),
  recolor: clay,
  surfaces: [{ use: "the clay shade", color: INSPECTION_PALETTE.clay }],
};

/** The lit two-sided material of one colour. */
function clay(color: number): THREE.Material {
  return new THREE.MeshLambertMaterial({
    color,
    side: THREE.DoubleSide,
    fog: false,
  });
}
