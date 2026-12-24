import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import type { IDetailNormalShaderPatch } from "./IDetailNormalShaderPatch";
import { detailNormalFragment } from "./detailNormalFragment";
import { detailNormalVertex } from "./detailNormalVertex";

/**
 * Capture one detail-normal operation and its texture-transform value. The
 * texture stays caller-owned; its updated matrix is copied so later texture
 * transform edits do not change the already registered shader uniform.
 *
 * The callback only needs source and uniforms and can therefore be registered
 * on the larger native Three program without narrowing other patch contracts.
 */
export function createDetailNormalShaderPatch(
  texture: THREE.Texture,
  scale: number,
): IDetailNormalShaderPatch {
  texture.updateMatrix();
  const uniforms: {
    detailNormalMap: THREE.IUniform<THREE.Texture>;
    detailNormalScale: THREE.IUniform<number>;
    detailNormalTransform: THREE.IUniform<THREE.Matrix3>;
  } = {
    detailNormalMap: { value: texture },
    detailNormalScale: { value: scale },
    detailNormalTransform: { value: texture.matrix.clone() },
  };
  return {
    key: "automovie-detail-normal",
    uniforms,
    apply: (
      shader: Pick<
        IAutoMovieRenderMaterialShaderSource,
        "vertexShader" | "fragmentShader" | "uniforms"
      >,
    ): void => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = detailNormalVertex(shader.vertexShader);
      shader.fragmentShader = detailNormalFragment(shader.fragmentShader);
    },
  };
}
