import * as THREE from "three";

import { isMeshPhysicalMaterial } from "../three-kinds/isMeshPhysicalMaterial";

/**
 * The share of the light behind a surface that its material stops, in [0, 1],
 * read without textures: opacity times what transmission leaves. A glow that
 * only adds light stops none.
 */
export function readSightStop(material: THREE.Material): number {
  if (!material.visible) return 0;
  if (material.transparent && material.blending === THREE.AdditiveBlending)
    return 0;
  return (
    (material.transparent ? material.opacity : 1) *
    (isMeshPhysicalMaterial(material) ? 1 - material.transmission : 1)
  );
}
