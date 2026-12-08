import * as THREE from "three";

import { hasMaterialDisplacement } from "../displayed-geometry/hasMaterialDisplacement";
import { isMeshBasicMaterial } from "../three-kinds/isMeshBasicMaterial";
import { isMeshLambertMaterial } from "../three-kinds/isMeshLambertMaterial";
import { isMeshPhongMaterial } from "../three-kinds/isMeshPhongMaterial";
import { isMeshPhysicalMaterial } from "../three-kinds/isMeshPhysicalMaterial";
import { isMeshStandardMaterial } from "../three-kinds/isMeshStandardMaterial";

/**
 * Admits only built-in rigid surface coverage reproduced by the binary mask.
 */
export function nativeOpaqueMaterial(material: THREE.Material): boolean {
  if (
    !(
      isMeshBasicMaterial(material) ||
      isMeshStandardMaterial(material) ||
      isMeshPhysicalMaterial(material) ||
      isMeshLambertMaterial(material) ||
      isMeshPhongMaterial(material)
    ) ||
    ![
      THREE.MeshBasicMaterial,
      THREE.MeshStandardMaterial,
      THREE.MeshPhysicalMaterial,
      THREE.MeshLambertMaterial,
      THREE.MeshPhongMaterial,
    ].some((type: unknown): boolean => material.constructor === type)
  )
    return false;
  return (
    material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile &&
    material.onBeforeRender === THREE.Material.prototype.onBeforeRender &&
    material.precision === null &&
    material.side === THREE.FrontSide &&
    (!isMeshPhysicalMaterial(material) ||
      material.transmission === 0) &&
    !material.transparent &&
    material.opacity === 1 &&
    (material.blending === THREE.NormalBlending ||
      material.blending === THREE.NoBlending) &&
    material.alphaTest === 0 &&
    !material.alphaHash &&
    !material.alphaToCoverage &&
    !material.wireframe &&
    !material.polygonOffset &&
    !material.stencilWrite &&
    material.depthTest &&
    material.depthWrite &&
    material.depthFunc === THREE.LessEqualDepth &&
    material.colorWrite &&
    !material.clippingPlanes?.length &&
    !hasMaterialDisplacement(material)
  );
}
