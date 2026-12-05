import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/IAutoMovieRenderMaterialShaderPatch";
import { dualQuaternionSkinningVertex } from "./dualQuaternionSkinningVertex";

/**
 * One dual quaternion skinning operation for the material compile hook. It
 * rewrites the vertex source only; uniforms, fragment source and the native
 * program configuration stay with the caller and the other registered patches.
 */
export function createDualQuaternionSkinningShaderPatch(): IAutoMovieRenderMaterialShaderPatch {
  return {
    key: "automovie-dual-quaternion-skinning",
    apply: (
      shader: ICreateDualQuaternionSkinningShaderPatchApplyShader,
    ): void => {
      shader.vertexShader = dualQuaternionSkinningVertex(shader.vertexShader);
    },
  };
}

interface ICreateDualQuaternionSkinningShaderPatchApplyShader {
  vertexShader: string;
}
