import * as THREE from "three";

import { isDrawn } from "../three-kinds/isDrawn";

/**
 * The drawn objects whose every material states a display colour (`toneMapped:
 * false`), each with its layer mask, so the film response stage draws them
 * after the response and leaves them out of the scene's linear light.
 */
export function collectFilmOverlays(
  scene: THREE.Scene,
): Map<THREE.Object3D, number> {
  const overlays: Map<THREE.Object3D, number> = new Map();
  scene.traverse((object: THREE.Object3D): void => {
    if (!isDrawn(object) || object.layers.mask === 0) return;
    const material: THREE.Material | THREE.Material[] = object.material;
    if (Array.isArray(material)) {
      if (material.length === 0) return;
      for (let i: number = 0; i < material.length; ++i)
        if (material[i]!.toneMapped !== false) return;
      overlays.set(object, object.layers.mask);
    } else if (material.toneMapped === false) {
      overlays.set(object, object.layers.mask);
    }
  });
  return overlays;
}
