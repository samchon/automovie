import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import { slopeVarianceFragment } from "./slopeVarianceFragment";

/**
 * Let a relief that is seen small shine as rough as its slopes are spread.
 *
 * The material must carry a tangent-space `normalMap`. Patches that put their
 * code just before the normal, such as a detail map or an overlay, are
 * registered first, so that the roughness gets the variance of all of them.
 */
export function applySlopeVarianceShading(
  material: THREE.MeshStandardMaterial,
): void {
  addReadableVertexPatch(material, {
    key: "automovie-slope-variance",
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      shader.fragmentShader = slopeVarianceFragment(shader.fragmentShader);
    },
  });
}
