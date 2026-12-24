import type * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { EDGE_WIDTH } from "../render-modes/EDGE_WIDTH";
import { applyStructuralMode } from "../render-modes/applyStructuralMode";
import { applyValueMode } from "../render-modes/applyValueMode";
import { createOutlineDrawer } from "../render-modes/createOutlineDrawer";
import { makeOutlineBodyMaterial } from "../render-modes/makeOutlineBodyMaterial";
import { numberOutlineBodies } from "../render-modes/numberOutlineBodies";

/**
 * White lines on black where the picture passes from one body to another, where
 * a body steps back behind itself and where it folds, each kind on its own
 * switch.
 *
 * The applied scene writes distances, body numbers and normals, from which the
 * drawer finds the lines and gives them their width in pixels. So an open sheet
 * and a hard edge have lines as a closed smooth body has, and a line is as wide
 * on a far or a scaled body as on a near one.
 */
export const OUTLINE_PASS: IAutoMovieRenderPass = {
  id: "outline",
  label: "Outline",
  description:
    "White lines on black around the objects, where one steps back behind itself and along its folds.",
  parameters: [
    {
      type: "number",
      id: "width",
      label: "Width",
      unit: "px",
      minimum: 0,
      default: EDGE_WIDTH,
    },
    { type: "switch", id: "bodies", label: "Around objects", default: true },
    { type: "switch", id: "steps", label: "At steps in depth", default: true },
    { type: "switch", id: "folds", label: "Along folds", default: true },
    {
      type: "number",
      id: "angle",
      label: "Fold from",
      unit: "deg",
      minimum: 0,
      maximum: 180,
      default: 30,
      when: { parameter: "folds", values: [true] },
    },
  ],
  apply: (scene: THREE.Scene): IAutoMovieRenderModeHandle =>
    applyStructuralMode(scene, (): IAutoMovieRenderModeHandle => {
      const handle: IAutoMovieRenderModeHandle = applyValueMode(
        scene,
        "outline",
        makeOutlineBodyMaterial,
      );
      numberOutlineBodies(scene);
      return handle;
    }),
  open: createOutlineDrawer,
};
