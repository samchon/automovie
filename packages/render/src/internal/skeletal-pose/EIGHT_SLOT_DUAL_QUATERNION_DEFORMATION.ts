import type * as THREE from "three";

import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { applyEightSlotSkinning } from "./applyEightSlotSkinning";

/** Skin by dual quaternions, up to eight influences. */
export const EIGHT_SLOT_DUAL_QUATERNION_DEFORMATION: IVertexDeformation = {
  install: (material: THREE.Material): void =>
    applyEightSlotSkinning(material, true),
  bounded: false,
};
