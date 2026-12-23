import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { applyDualQuaternionSkinning } from "./applyDualQuaternionSkinning";

/** Skin by dual quaternions, up to four influences. */
export const DUAL_QUATERNION_DEFORMATION: IVertexDeformation = {
  install: applyDualQuaternionSkinning,
  bounded: false,
};
