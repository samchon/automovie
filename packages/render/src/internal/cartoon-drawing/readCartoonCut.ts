import type * as THREE from "three";

/**
 * The coverage at which a material cuts its picture. One that blends or covers
 * samples instead has no such share, and is cut at the half where it covers most.
 */
export function readCartoonCut(material: THREE.Material): number {
  if (material.alphaTest > 0) return material.alphaTest;
  return material.transparent || material.alphaToCoverage || material.alphaHash
    ? 0.5
    : 0;
}
