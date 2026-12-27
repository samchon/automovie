import { editShader } from "../shader-program/editShader";
import { DQ_SKINNING_BASE_GLSL } from "./DQ_SKINNING_BASE_GLSL";
import { DQ_SKINNING_NORMAL_GLSL } from "./DQ_SKINNING_NORMAL_GLSL";
import { DQ_SKINNING_PARS_GLSL } from "./DQ_SKINNING_PARS_GLSL";
import { DQ_SKINNING_POSITION_GLSL } from "./DQ_SKINNING_POSITION_GLSL";

/**
 * Replace a vertex shader's linear blend skinning with dual quaternion
 * skinning, the formula `skinMesh` evaluates in the engine.
 *
 * Three's bone matrix for joint `j` is `B_j = G P_j R_j^-1`, with `G` the model's
 * world placement at draw time, and its attached bind gives `bindMatrixInverse
 * = (G T)^-1` for the part transform `T`. The skin is the blend of `K_j =
 * bindMatrixInverse * B_j * bindMatrix = T^-1 P_j R_j^-1 T`, which cancels `G`
 * and stays rigid for a rigid or uniformly scaled `T`. All `B_j` share the scale
 * of `G`, and a common rigid change of frame passes through the blend, so the
 * shader blends the `B_j` over their scale and applies the two bind matrices once
 * to the result. A `DualQuaternionSkeleton` states each `B_j` as a unit dual
 * quaternion with its sign. A plain skeleton's come from its matrices through
 * Shepperd's method. The influences are summed by weight, divided by the length
 * of the rotation part and applied to the morphed position. Normals and tangents
 * turn by the blended rotation, to which `skinNormalVertex` adds what the changing
 * weights do.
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
