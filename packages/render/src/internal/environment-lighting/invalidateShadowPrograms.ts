import * as THREE from "three";

import { isLine } from "../three-kinds/isLine";
import { isMesh } from "../three-kinds/isMesh";
import { isPoints } from "../three-kinds/isPoints";
import { isSprite } from "../three-kinds/isSprite";

/**
 * Invalidate unique scene materials after the effective shadow enablement or
 * filter changes. Three's program keys include shadow state, but changing the
 * renderer flag alone does not always reevaluate an existing material
 * program. The public needsUpdate boundary makes that changed state
 * observable without touching SDK methods or caches. Shared materials are
 * marked only once.
 */
export function invalidateShadowPrograms(scene: THREE.Scene): void {
  const materials: Set<THREE.Material> = new Set();
  if (scene.overrideMaterial !== null) materials.add(scene.overrideMaterial);
  scene.traverse((object: THREE.Object3D): void => {
    // Every drawable that carries materials: meshes, lines, points, sprites.
    if (
      isMesh(object) ||
      isLine(object) ||
      isPoints(object)
    ) {
      if (Array.isArray(object.material)) {
        for (const value of object.material) materials.add(value);
      } else {
        materials.add(object.material);
      }
    } else if (isSprite(object)) materials.add(object.material);
  });
  for (const material of materials) material.needsUpdate = true;
}
