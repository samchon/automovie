import { editShader } from "../shader-program/editShader";
import { DQ_SKINNING_BASE_GLSL } from "./DQ_SKINNING_BASE_GLSL";
import { DQ_SKINNING_NORMAL_GLSL } from "./DQ_SKINNING_NORMAL_GLSL";
import { DQ_SKINNING_PARS_GLSL } from "./DQ_SKINNING_PARS_GLSL";
import { DQ_SKINNING_POSITION_GLSL } from "./DQ_SKINNING_POSITION_GLSL";

/**
 * Replace a vertex shader's linear blend skinning with dual quaternion
 * skinning, the formula `skinMesh` evaluates in the engine.
 *
 * Three's bone matrix for joint `j` is `G P_j R_j^-1`, with `G` the model's
 * world placement at draw time, and its attached bind gives `bindMatrixInverse
 * = (G T)^-1` for the part transform `T`. The shader therefore blends `K_j =
 * bindMatrixInverse * boneMatrix_j * bindMatrix = T^-1 P_j R_j^-1 T`, which
 * cancels `G` and stays rigid for a rigid or uniformly scaled `T`. Each `K_j`
 * becomes a unit dual quaternion through Shepperd's matrix-to-quaternion
 * method; all influences are aligned to the hemisphere of the largest weight (the
 * lowest slot on a tie), summed by weight, divided by the length of the
 * rotation part and applied to the morphed position. Normals and tangents turn
 * by the blended rotation alone. The result is already in the part's frame, so
 * no `bindMatrixInverse` follows.
 *
 * Each stretch slot already acts in the world at bind. Its weighted result
 * returns to part coordinates through `inverse(bindMatrix)` before the rigid
 * blend. Three's live attached inverse would apply the placement twice.
 *
 * The blend is computed once after `skinbase_vertex` and read by the normal and
 * position chunks, so depth and distance shaders, which skip the normal chunk,
 * still skin their positions. A shader missing the skinning parameter, base or
 * position chunk is refused rather than left on linear skinning.
 */
export function dualQuaternionSkinningVertex(vertexShader: string): string {
  return editShader(vertexShader, [
    { place: "skinning_pars_vertex", after: DQ_SKINNING_PARS_GLSL },
    { place: "skinbase_vertex", after: DQ_SKINNING_BASE_GLSL },
    {
      place: "skinnormal_vertex",
      replace: DQ_SKINNING_NORMAL_GLSL,
      optional: true,
    },
    { place: "skinning_vertex", replace: DQ_SKINNING_POSITION_GLSL },
  ]);
}
