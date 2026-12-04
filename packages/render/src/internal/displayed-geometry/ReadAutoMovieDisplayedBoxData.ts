import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { createDualQuaternionSkinningShaderPatch } from "../skeletal-pose/createDualQuaternionSkinningShaderPatch";

/*
 * Program identity from the owned dual-quaternion shader builder.
 */
export const DUAL_QUATERNION_SHADER_KEY: string =
  createDualQuaternionSkinningShaderPatch().key;

/*
 * The three local coordinates of every box corner.
 */
export const BOX_AXES = ["x", "y", "z"] as const;

export const IDENTITY_COLLIDER_POSE = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
} satisfies IAutoMoviePreparePhysicalGeometry.ICollider["pose"];
