import * as THREE from "three";

import { isMeshPhysicalMaterial } from "../three-kinds/isMeshPhysicalMaterial";

/**
 * How much of what lies behind it a surface hides, from zero to one: its opacity
 * where it is blended, less what it transmits. A flame that only adds light
 * hides nothing.
 */
export function readHidingShare(material: THREE.Material): number {
  if (
    material.blending === THREE.AdditiveBlending ||
    material.blending === THREE.SubtractiveBlending
  )
    return 0;
  const through: number = isMeshPhysicalMaterial(material)
    ? material.transmission
    : 0;
  return (material.transparent ? material.opacity : 1) * (1 - through);
}
