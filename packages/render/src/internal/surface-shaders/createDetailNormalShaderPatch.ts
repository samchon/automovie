import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/IAutoMovieRenderMaterialShaderSource";
import { detailNormalFragment } from "./detailNormalFragment";
import { detailNormalVertex } from "./detailNormalVertex";

/*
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
): createDetailNormalShaderPatch.IPatch {
  texture.updateMatrix();
  const uniforms: ICreateDetailNormalShaderPatchUniforms = {
    detailNormalMap: { value: texture },
    detailNormalScale: { value: scale },
    detailNormalTransform: { value: texture.matrix.clone() },
  };
  return {
    key: "automovie-detail-normal",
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

/** Named shapes and data of `createDetailNormalShaderPatch`. */
export namespace createDetailNormalShaderPatch {
  /*
   * One detail-normal shader edit and its program-cache contribution.
   */
  export interface IPatch {
    /*
     * Stable program-cache contribution for this operation.
     */
    key: string;

    /*
     * Edits the shader source and attaches the captured detail uniforms.
     */
    apply: (
      shader: Pick<
        IAutoMovieRenderMaterialShaderSource,
        "vertexShader" | "fragmentShader" | "uniforms"
      >,
    ) => void;
  }
}

interface ICreateDetailNormalShaderPatchUniformsDetailNormalMap {
  value: THREE.Texture<unknown, THREE.TextureEventMap>;
}

interface ICreateDetailNormalShaderPatchUniformsDetailNormalScale {
  value: number;
}

interface ICreateDetailNormalShaderPatchUniformsDetailNormalTransform {
  value: THREE.Matrix3;
}

interface ICreateDetailNormalShaderPatchUniforms {
  detailNormalMap: ICreateDetailNormalShaderPatchUniformsDetailNormalMap;
  detailNormalScale: ICreateDetailNormalShaderPatchUniformsDetailNormalScale;
  detailNormalTransform: ICreateDetailNormalShaderPatchUniformsDetailNormalTransform;
}
