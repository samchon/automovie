import * as THREE from "three";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import { hasMaterialDisplacement } from "./hasMaterialDisplacement";

/**
 * Admit one opaque stock surface material, leaving its vertex program to the
 * caller.
 */
export function supportsStockDisplayedSurface(material: THREE.Material): boolean {
  return (
    (AutoMovieRenderThreeKind.isMeshStandardMaterial(material) ||
      AutoMovieRenderThreeKind.isMeshBasicMaterial(material) ||
      AutoMovieRenderThreeKind.isMeshLambertMaterial(material) ||
      AutoMovieRenderThreeKind.isMeshPhongMaterial(material)) &&
    material.visible &&
    !material.transparent &&
    !material.wireframe &&
    !material.alphaHash &&
    material.alphaTest === 0 &&
    !material.clippingPlanes?.length &&
    !hasMaterialDisplacement(material) &&
    material.side !== THREE.BackSide &&
    material.onBeforeRender === THREE.Material.prototype.onBeforeRender
  );
}
