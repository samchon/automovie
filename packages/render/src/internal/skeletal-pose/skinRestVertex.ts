import { editShader } from "../shader-program/editShader";
import { SKIN_REST_LINEAR_GLSL } from "./SKIN_REST_LINEAR_GLSL";
import { SKIN_REST_PARS_GLSL } from "./SKIN_REST_PARS_GLSL";

/**
 * Let a vertex shader blend any number of influences in a vertex.
 *
 * Apply it after `dualQuaternionSkinningVertex`, so its functions stand before
 * the dual quaternion ones that call them.
 */
export function skinRestVertex(vertexShader: string): string {
  return editShader(vertexShader, [
    { place: "skinning_pars_vertex", after: SKIN_REST_PARS_GLSL },
    { place: "skinbase_vertex", after: SKIN_REST_LINEAR_GLSL },
  ]);
}
