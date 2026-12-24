import type { IAutoMovieInspectionPass } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { EDGE_WIDTH } from "../render-modes/EDGE_WIDTH";
import { applyEdgeMode } from "../render-modes/applyEdgeMode";
import { applyStructuralMode } from "../render-modes/applyStructuralMode";

/**
 * White contours on black: black fills with inverted-hull shells around them,
 * extruded in each model's own space. Object and instance scaling and the
 * camera's projection affect the drawn thickness.
 */
export const OUTLINE_PASS: IAutoMovieRenderPass = {
  id: "outline",
  label: "Outline",
  description: "White contours of the objects on black.",
  parameters: [
    {
      type: "number",
      id: "width",
      label: "Width",
      unit: "m",
      minimum: 0,
      default: EDGE_WIDTH,
    },
  ],
  apply: (
    scene: THREE.Scene,
    values: IAutoMovieInspectionPass.IValues,
  ): IAutoMovieRenderModeHandle =>
    applyStructuralMode(
      scene,
      (): IAutoMovieRenderModeHandle =>
        applyEdgeMode(scene, Number(values.width)),
    ),
};
