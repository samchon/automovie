import type * as THREE from "three";

import { BLENDED_CASTERS } from "./BLENDED_CASTERS";
import { bindShadowMask } from "./bindShadowMask";

/**
 * A blend receives shadows but cannot cast its opaque silhouette. Restore
 * casting only when that blend suppressed it, preserving excluded surfaces.
 */
export function applyMaterialCasting(
  mesh: THREE.Mesh,
  eligible: boolean = mesh.castShadow || BLENDED_CASTERS.has(mesh),
): void {
  const materials: THREE.Material[] = Array.isArray(mesh.material)
    ? mesh.material
    : [mesh.material];
  const blended: boolean = eligible && materials.some(
    (material: THREE.Material): boolean => material.transparent,
  );
  if (blended) BLENDED_CASTERS.add(mesh);
  else BLENDED_CASTERS.delete(mesh);
  mesh.castShadow = eligible && !blended;
  if (mesh.castShadow && materials.some(
    (material: THREE.Material): boolean => material.alphaTest > 0,
  )) bindShadowMask(mesh);
}
