import type {
  IAutoMovieDepthRange,
  IAutoMovieInspectionPass,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { DEFAULT_DEPTH_RANGE } from "../render-modes/DEFAULT_DEPTH_RANGE";
import type { IRelativeDepthScratch } from "../render-modes/IRelativeDepthScratch";
import { applyStructuralMode } from "../render-modes/applyStructuralMode";
import { applyValueMode } from "../render-modes/applyValueMode";
import { createRelativeDepthScratch } from "../render-modes/createRelativeDepthScratch";
import { disposeRelativeDepthScratch } from "../render-modes/disposeRelativeDepthScratch";
import { drawRelativeDepthPass } from "../render-modes/drawRelativeDepthPass";
import { makeInverseDepthMaterial } from "../render-modes/makeInverseDepthMaterial";
import { makeNormalizedDepthMaterial } from "../render-modes/makeNormalizedDepthMaterial";
import { readDepthGrey } from "../render-modes/readDepthGrey";

/**
 * Camera-space distance as grey, near bright, independent of the camera's own
 * near and far planes. The background is black.
 *
 * `linear` and `inverse` map one range in metres, so a surface at one distance
 * keeps its grey. `relative` stretches inverse distance to each frame's own
 * nearest and farthest surface, as the depth annotators of control adapters
 * (MiDaS, Depth Anything V2) normalize; the scene then writes the reciprocal
 * distance alone and the drawer normalizes it.
 */
export const DEPTH_PASS: IAutoMovieRenderPass = {
  id: "depth",
  label: "Depth",
  description: "Distance from the camera as grey, near bright.",
  parameters: [
    {
      type: "choice",
      id: "range",
      label: "Range",
      choices: [
        { id: "linear", label: "linear in distance" },
        { id: "inverse", label: "linear in inverse distance" },
        { id: "relative", label: "each frame's own" },
      ],
      default: DEFAULT_DEPTH_RANGE.law,
    },
    {
      type: "number",
      id: "near",
      label: "White at",
      unit: "m",
      minimum: 0,
      default: DEFAULT_DEPTH_RANGE.near,
      when: { parameter: "range", values: ["linear", "inverse"] },
    },
    {
      type: "number",
      id: "far",
      label: "Black at",
      unit: "m",
      minimum: 0,
      default: DEFAULT_DEPTH_RANGE.far,
      when: { parameter: "range", values: ["linear", "inverse"] },
    },
  ],
  admit: (values: IAutoMovieInspectionPass.IValues): void => {
    const range: IAutoMovieDepthRange | null = rangeOf(values);
    if (range !== null) readDepthGrey(range);
  },
  apply: (
    scene: THREE.Scene,
    values: IAutoMovieInspectionPass.IValues,
  ): IAutoMovieRenderModeHandle =>
    applyStructuralMode(scene, (): IAutoMovieRenderModeHandle => {
      const range: IAutoMovieDepthRange | null = rangeOf(values);
      return applyValueMode(
        scene,
        "depth",
        (): THREE.ShaderMaterial =>
          range === null
            ? makeInverseDepthMaterial()
            : makeNormalizedDepthMaterial(range),
      );
    }),
  open: (): IAutoMovieRenderPass.IDrawer => {
    const scratch: IRelativeDepthScratch = createRelativeDepthScratch();
    return {
      draw: (props: IAutoMovieRenderPass.IDrawProps): void => {
        if (rangeOf(props.values) === null)
          drawRelativeDepthPass(
            scratch,
            props.renderer,
            props.scene,
            props.camera,
            props.width,
            props.height,
          );
        else props.renderer.render(props.scene, props.camera);
      },
      dispose: (): void => disposeRelativeDepthScratch(scratch),
    };
  },
};

/** The stated range, or null when each frame has its own. */
function rangeOf(
  values: IAutoMovieInspectionPass.IValues,
): IAutoMovieDepthRange | null {
  return values.range === "relative"
    ? null
    : {
        law: values.range === "inverse" ? "inverse" : "linear",
        near: Number(values.near),
        far: Number(values.far),
      };
}
