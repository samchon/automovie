import * as THREE from "three";

import { isMeshPhysicalMaterial } from "../three-kinds/isMeshPhysicalMaterial";

/**
 * Whether a material draws opaque: neither blended nor transmissive.
 */
export function drawsOpaque(material: THREE.Material): boolean {
  return (
    !material.transparent &&
    !(
      isMeshPhysicalMaterial(material) &&
      material.transmission > 0
    )
  );
}
