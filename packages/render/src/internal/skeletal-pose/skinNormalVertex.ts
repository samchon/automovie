import { editShader } from "../shader-program/editShader";
import { SKIN_NORMAL_GLSL } from "./SKIN_NORMAL_GLSL";
import { SKIN_NORMAL_PARS_GLSL } from "./SKIN_NORMAL_PARS_GLSL";

/**
 * Give a vertex shader the normals of the posed surface of a skin, whichever way
 * the skin blends. A program without normals keeps none.
 */
export function skinNormalVertex(vertexShader: string): string {
  return editShader(vertexShader, [
    { place: "skinning_pars_vertex", after: SKIN_NORMAL_PARS_GLSL },
    { place: "skinnormal_vertex", replace: SKIN_NORMAL_GLSL, optional: true },
  ]);
}
