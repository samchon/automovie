import type * as THREE from "three";

import { AutoMovieRenderDetailNormalShading } from "../../AutoMovieRenderDetailNormalShading";
import { AutoMovieRenderMaterial } from "../../AutoMovieRenderMaterial";
import type { IAutoMovieRenderMaterialShaderSource } from "../../IAutoMovieRenderMaterialShaderSource";

/*
 * Blend a second tangent-space normal map over a material's normal map: the
 * detail map is sampled over the first UV set through its own texture
 * transform, its slopes scaled by `scale`, and the two combined by whiteout
 * blending, `normalize(vec3(n1.xy + n2.xy, n1.z * n2.z))`, so a fine relief
 * tiled over a coarser one keeps both. The material must already carry a
 * tangent-space `normalMap`.
 */
export function applyDetailNormal(
  material: THREE.MeshPhysicalMaterial,
  texture: THREE.Texture,
  scale: number,
): void {
  const patch: IApplyDetailNormalPatch =
    AutoMovieRenderDetailNormalShading.createShaderPatch(texture, scale);
  material.userData.detailNormal = { texture, scale };
  AutoMovieRenderMaterial.addShaderPatch(material, patch);
}

interface IApplyDetailNormalPatch {
  key: string;
  apply: (
    shader: Pick<
      IAutoMovieRenderMaterialShaderSource,
      "vertexShader" | "fragmentShader" | "uniforms"
    >,
  ) => void;
}
