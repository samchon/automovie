import type * as THREE from "three";

import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { applyEightSlotSkinning } from "./applyEightSlotSkinning";

/** Skin by linear blending, up to eight influences. */
export const EIGHT_SLOT_LINEAR_DEFORMATION: IVertexDeformation = {
  install: (material: THREE.Material): void =>
    applyEightSlotSkinning(material, false),
  bounded: false,
};
