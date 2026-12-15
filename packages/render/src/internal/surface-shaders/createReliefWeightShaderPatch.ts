import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { reliefWeightFragment } from "./reliefWeightFragment";
import { reliefWeightVertex } from "./reliefWeightVertex";

/**
 * One relief-weight operation for the material compile hook. The callback
 * changes only the vertex and fragment source; uniforms and the native program
 * configuration remain with the caller and other registered operations.
 */
export function createReliefWeightShaderPatch(): IAutoMovieRenderMaterialShaderPatch {
  return {
    key: "automovie-relief-weights",
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      shader.vertexShader = reliefWeightVertex(shader.vertexShader);
      shader.fragmentShader = reliefWeightFragment(shader.fragmentShader);
    },
  };
}
