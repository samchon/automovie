import * as THREE from "three";

import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import { isDrawBindingHook } from "../skeletal-pose/isDrawBindingHook";
import { isMeshBasicMaterial } from "../three-kinds/isMeshBasicMaterial";
import { isMeshLambertMaterial } from "../three-kinds/isMeshLambertMaterial";
import { isMeshPhongMaterial } from "../three-kinds/isMeshPhongMaterial";
import { isMeshStandardMaterial } from "../three-kinds/isMeshStandardMaterial";
import { hasMaterialDisplacement } from "./hasMaterialDisplacement";

/**
 * Admit one stock surface material that covers solidly what lies behind it,
 * leaving its vertex program to the caller.
 */
export function supportsStockDisplayedSurface(
  material: THREE.Material,
): boolean {
  return (
    (isMeshStandardMaterial(material) ||
      isMeshBasicMaterial(material) ||
      isMeshLambertMaterial(material) ||
      isMeshPhongMaterial(material)) &&
    material.visible &&
    !material.transparent &&
    !material.wireframe &&
    !material.alphaHash &&
    material.alphaTest === 0 &&
    !material.clippingPlanes?.length &&
    !hasMaterialDisplacement(material) &&
    material.side !== THREE.BackSide &&
    (material.onBeforeRender === THREE.Material.prototype.onBeforeRender ||
      isDrawBindingHook(material.onBeforeRender))
  );
}
