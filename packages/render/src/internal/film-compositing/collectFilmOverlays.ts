import type * as THREE from "three";

import { listShownObjects } from "../scene-assembly/listShownObjects";
import { isDrawn } from "../three-kinds/isDrawn";
import type { IFilmOverlays } from "./IFilmOverlays";

/**
 * The visible objects whose every material states a display colour (`toneMapped:
 * false`), each with its layer mask, so the film response stage draws them
 * after the response and leaves them out of the scene's linear light. The layers
 * of all other visible objects come with them.
 *
 * @param shown The visible objects of the scene, where the caller lists them.
 */
export function collectFilmOverlays(
  scene: THREE.Scene,
  shown: readonly THREE.Object3D[] = listShownObjects(scene),
): IFilmOverlays {
  const masks: Map<THREE.Object3D, number> = new Map();
  let used: number = 0;
  for (const object of shown) {
    if (
      object.layers.mask !== 0 &&
      isDrawn(object) &&
      isOverlay(object.material)
    )
      masks.set(object, object.layers.mask);
    else used |= object.layers.mask;
  }
  return { masks, used };
}

/** Whether every material of an object states a display colour. */
function isOverlay(material: THREE.Material | THREE.Material[]): boolean {
  if (!Array.isArray(material)) return material.toneMapped === false;
  for (let i: number = 0; i < material.length; ++i)
    if (material[i]!.toneMapped !== false) return false;
  return material.length !== 0;
}
