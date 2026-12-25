import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import { SKIN_NORMAL_SHADER_KEY } from "./SKIN_NORMAL_SHADER_KEY";
import { addDrawBinding } from "./addDrawBinding";
import { createSkinSlopeBinding } from "./createSkinSlopeBinding";
import { createSkinSlopeUniforms } from "./createSkinSlopeUniforms";
import { skinNormalVertex } from "./skinNormalVertex";

/** Make a material light a skin by the normals of its posed surface. */
export function applySkinNormal(material: THREE.Material): void {
  const uniforms: ReturnType<typeof createSkinSlopeUniforms> =
    createSkinSlopeUniforms();
  addReadableVertexPatch(material, {
    key: SKIN_NORMAL_SHADER_KEY,
    uniforms,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = skinNormalVertex(shader.vertexShader);
    },
  });
  addDrawBinding(material, createSkinSlopeBinding(uniforms));
}
