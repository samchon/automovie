import * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { FRAGMENT } from "../diagnostic-overlays/FRAGMENT";
import { VERTEX } from "../diagnostic-overlays/VERTEX";
import { INSPECTION_PALETTE } from "../inspection-identity/INSPECTION_PALETTE";
import { overrideRenderModeMaterials } from "../render-modes/overrideRenderModeMaterials";

/**
 * Every surface in one unlit colour by the side seen, so an inverted, open or
 * inside-out surface shows where it is. Section planes cut it.
 */
export const FACES_PASS: IAutoMovieRenderPass = {
  id: "faces",
  label: "Front and back",
  description: "The front of every surface in one colour and its back in another.",
  parameters: [],
  apply: (scene: THREE.Scene): IAutoMovieRenderModeHandle =>
    overrideRenderModeMaterials(
      scene,
      "faces",
      (): THREE.Material =>
        new THREE.ShaderMaterial({
          uniforms: {
            frontColor: { value: new THREE.Color(INSPECTION_PALETTE.front) },
            backColor: { value: new THREE.Color(INSPECTION_PALETTE.back) },
          },
          vertexShader: VERTEX,
          fragmentShader: FRAGMENT,
          side: THREE.DoubleSide,
          clipping: true,
        }),
      { coverage: false, reuse: true },
    ),
  surfaces: [
    {
      use: "the front of a surface",
      color: INSPECTION_PALETTE.front,
      legend: "surface front",
    },
    {
      use: "the back of a surface",
      color: INSPECTION_PALETTE.back,
      legend: "surface back",
    },
  ],
};
