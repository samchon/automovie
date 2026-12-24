import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import { SKIN_REST_SHADER_KEY } from "./SKIN_REST_SHADER_KEY";
import { addDrawBinding } from "./addDrawBinding";
import { createSkinRestBinding } from "./createSkinRestBinding";
import { createSkinRestUniforms } from "./createSkinRestUniforms";
import { skinRestVertex } from "./skinRestVertex";

/** Make a material blend every influence of a vertex, not only the first four. */
export function applySkinRest(material: THREE.Material): void {
  const uniforms: ReturnType<typeof createSkinRestUniforms> = createSkinRestUniforms();
  addReadableVertexPatch(material, {
    key: SKIN_REST_SHADER_KEY,
    uniforms,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = skinRestVertex(shader.vertexShader);
    },
  });
  addDrawBinding(material, createSkinRestBinding(uniforms));
}
