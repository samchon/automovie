import type { IAutoMovieInspectionPass } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { applyStructuralMode } from "../render-modes/applyStructuralMode";
import { applyValueMode } from "../render-modes/applyValueMode";
import { makePositionMaterial } from "../render-modes/makePositionMaterial";

/**
 * The place in the world that each pixel shows, so a surface that stands still
 * keeps its colours while the camera moves. The background is black.
 */
export const POSITION_PASS: IAutoMovieRenderPass = {
  id: "position",
  label: "World position",
  description:
    "World x, y and z as red, green and blue, each rising from 0 to 1 and starting again every stated distance.",
  parameters: [
    {
      type: "number",
      id: "period",
      label: "Repeats every",
      unit: "m",
      minimum: 0,
      default: 1,
    },
  ],
  admit: (values: IAutoMovieInspectionPass.IValues): void => {
    if (Number(values.period) === 0)
      throw new Error("The distance after which positions repeat must be above 0 m.");
  },
  apply: (
    scene: THREE.Scene,
    values: IAutoMovieInspectionPass.IValues,
  ): IAutoMovieRenderModeHandle =>
    applyStructuralMode(
      scene,
      (): IAutoMovieRenderModeHandle =>
        applyValueMode(
          scene,
          "position",
          (): THREE.ShaderMaterial =>
            makePositionMaterial(Number(values.period)),
          String(values.period),
        ),
    ),
};
