import { createDualQuaternionSkinningShaderPatch } from "../skeletal-pose/createDualQuaternionSkinningShaderPatch";

/**
 * Program identity from the owned dual-quaternion shader builder.
 */
export const DUAL_QUATERNION_SHADER_KEY: string =
  createDualQuaternionSkinningShaderPatch().key;
