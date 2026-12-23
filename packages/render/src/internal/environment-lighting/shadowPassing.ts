import * as THREE from "three";

import { isShaderMaterial } from "../three-kinds/isShaderMaterial";

/**
 * The share of light that passes a material beyond what its opacity lets by, or
 * -1 for a material that stops all light where it is drawn.
 *
 * Glass passes its transmission. An additive glow stops nothing, and neither
 * does a blended program of its own, whose shape only that program knows.
 */
export function shadowPassing(material: THREE.Material): number {
  const transmission: number =
    material instanceof THREE.MeshPhysicalMaterial ? material.transmission : 0;
  if (!material.transparent) return transmission > 0 ? transmission : -1;
  return isShaderMaterial(material) ||
    material.blending === THREE.AdditiveBlending
    ? 1
    : transmission;
}
